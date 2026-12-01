mod config;
mod error;
mod plaid;
mod routes;
mod state;

use anyhow::Context;
use axum::{
    http::{Method, StatusCode},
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

    let app = Router::new()
        .route("/health", get(routes::health::health))
        .route("/plaid/link-token", post(routes::plaid::create_link_token))
        .route("/plaid/exchange-token", post(routes::plaid::exchange_token))
        .route("/accounts", get(routes::accounts::list_accounts))
        .route("/transactions", get(routes::transactions::list_transactions))
        .route("/transactions/sync", post(routes::transactions::sync_transactions))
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

async fn not_found() -> (StatusCode, Json<Value>) {
    (StatusCode::NOT_FOUND, Json(json!({ "error": "not found" })))
}
