mod config;
mod error;
mod plaid;
mod routes;
mod state;
mod sync;

use anyhow::Context;
use axum::{
    extract::State,
    http::{Method, StatusCode},
    middleware::Next,
    response::Json,
    routing::{get, post},
    Router,
};
use serde_json::{json, Value};
use sqlx::postgres::PgPoolOptions;
use std::net::SocketAddr;
use tower_http::{
    cors::{Any, CorsLayer},
    trace::TraceLayer,
};
use tracing_subscriber::{layer::SubscriberExt, util::SubscriberInitExt};

use crate::{config::Config, plaid::PlaidClient, state::AppState};

#[tokio::main]
async fn main() -> anyhow::Result<()> {
    dotenvy::dotenv().ok();

    tracing_subscriber::registry()
        .with(tracing_subscriber::EnvFilter::try_from_default_env().unwrap_or_else(|_| {
            "pocket_money_api=debug,tower_http=debug".into()
        }))
        .with(tracing_subscriber::fmt::layer())
        .init();

    let config = Config::from_env().context("Failed to load configuration")?;

    let db = PgPoolOptions::new()
        .max_connections(config.db_max_connections)
        .connect(&config.database_url)
        .await
        .context("Failed to connect to database")?;

    tracing::info!("Database pool connected");

    let plaid = PlaidClient::new(
        config.plaid_client_id.clone(),
        if config.plaid_env == "production" {
            config.plaid_production_secret.clone()
        } else {
            config.plaid_sandbox_secret.clone()
        },
        &config.plaid_env,
    );

    let state = AppState { db, config: config.clone(), plaid };

    {
        let bg_state = state.clone();
        tokio::spawn(async move {
            loop {
                tokio::time::sleep(tokio::time::Duration::from_secs(30 * 60)).await;
                if let Err(e) = crate::sync::sync_all(&bg_state.db, &bg_state.plaid).await {
                    tracing::error!("Background sync failed: {}", e);
                }
            }
        });
    }

    let mut origins = vec![
        "http://localhost:3000".parse::<axum::http::HeaderValue>()?,
    ];
    if let Some(ref origin) = config.cors_origin {
        origins.push(origin.parse::<axum::http::HeaderValue>()?);
    }

    let cors = CorsLayer::new()
        .allow_origin(origins)
        .allow_methods([Method::GET, Method::POST, Method::PUT, Method::DELETE, Method::OPTIONS])
        .allow_headers(Any);

    let protected = Router::new()
        .route("/plaid/link-token", post(routes::plaid::create_link_token))
        .route("/plaid/exchange-token", post(routes::plaid::exchange_token))
        .route("/accounts", get(routes::accounts::list_accounts))
        .route("/accounts/all", get(routes::accounts::list_all_accounts))
        .route("/accounts/{id}/hidden", post(routes::accounts::set_account_hidden))
        .route("/accounts/refresh-balances", post(routes::accounts::refresh_balances))
        .route("/spending/summary", get(routes::spending::get_summary))
        .route("/spending/daily", get(routes::spending::get_daily_spend))
        .route("/spending/trend", get(routes::spending::get_trend))
        .route("/spending/net-worth", get(routes::spending::get_net_worth))
        .route("/spending/budgets", get(routes::spending::get_budgets))
        .route("/spending/budgets", post(routes::spending::set_budget))
        .route("/spending/recurring", get(routes::spending::get_recurring))
        .route("/spending/recurring/dismiss", post(routes::spending::dismiss_recurring))
        .route("/transactions", get(routes::transactions::list_transactions))
        .route("/transactions/sync", post(routes::transactions::sync_transactions))
        .route("/transactions/{id}", axum::routing::patch(routes::transactions::update_transaction))
        .route_layer(axum::middleware::from_fn_with_state(state.clone(), validate_api_secret));

    let app = Router::new()
        .route("/health", get(routes::health::health))
        .merge(protected)
        .fallback(not_found)
        .layer(TraceLayer::new_for_http())
        .layer(cors)
        .with_state(state);

    let addr = SocketAddr::from(([0, 0, 0, 0], config.port));
    tracing::info!("Listening on {}", addr);

    let listener = tokio::net::TcpListener::bind(addr).await?;
    axum::serve(listener, app).await?;

    Ok(())
}

async fn validate_api_secret(
    State(state): State<AppState>,
    request: axum::extract::Request,
    next: Next,
) -> Result<axum::response::Response, (StatusCode, Json<Value>)> {
    let secret = request
        .headers()
        .get("X-API-Secret")
        .and_then(|v| v.to_str().ok());

    if secret != Some(state.config.api_secret.as_str()) {
        return Err((StatusCode::UNAUTHORIZED, Json(json!({ "error": "unauthorized" }))));
    }

    Ok(next.run(request).await)
}

async fn not_found() -> (StatusCode, Json<Value>) {
    (StatusCode::NOT_FOUND, Json(json!({ "error": "not found" })))
}
