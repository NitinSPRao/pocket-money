use sqlx::PgPool;
use crate::config::Config;
use crate::plaid::PlaidClient;

#[derive(Clone)]
pub struct AppState {
    pub db: PgPool,
    pub config: Config,
    pub plaid: PlaidClient,
}
