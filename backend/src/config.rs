use anyhow::{Context, Result};

#[derive(Clone)]
pub struct Config {
    pub database_url: String,
    pub db_max_connections: u32,
    pub plaid_client_id: String,
    pub plaid_sandbox_secret: String,
    pub plaid_production_secret: String,
    pub plaid_env: String,
    pub port: u16,
    pub cors_origin: Option<String>,
    pub api_secret: String,
}

impl Config {
    pub fn from_env() -> Result<Self> {
        let database_url = require_env("DATABASE_URL")?;

        let db_max_connections = std::env::var("DATABASE_MAX_CONNECTIONS")
            .ok()
            .and_then(|v| v.parse().ok())
            .unwrap_or(5);

        let port = std::env::var("PORT")
            .ok()
            .and_then(|v| v.parse().ok())
            .unwrap_or(8080);

        Ok(Config {
            database_url,
            db_max_connections,
            plaid_client_id: require_env("PLAID_CLIENT_ID")?,
            plaid_sandbox_secret: require_env("PLAID_SANDBOX_SECRET")?,
            plaid_production_secret: require_env("PLAID_PRODUCTION_SECRET")?,
            plaid_env: std::env::var("PLAID_ENV").unwrap_or_else(|_| "sandbox".to_string()),
            port,
            cors_origin: std::env::var("CORS_ORIGIN").ok(),
            api_secret: require_env("API_SECRET")?,
        })
    }
}

fn require_env(key: &str) -> Result<String> {
    std::env::var(key).with_context(|| format!("Missing required environment variable: {}", key))
}
