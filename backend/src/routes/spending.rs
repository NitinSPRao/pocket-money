use axum::{
    extract::{Query, State},
    http::StatusCode,
    response::Json,
};
use chrono::Datelike;
use rust_decimal::Decimal;
use serde::{Deserialize, Serialize};
use serde_json::{json, Value};

use crate::{error::AppResult, state::AppState};

#[derive(Deserialize)]
pub struct MonthParams {
    year: Option<i32>,
    month: Option<i32>,
}

pub async fn get_summary(
    State(state): State<AppState>,
    Query(params): Query<MonthParams>,
) -> AppResult<(StatusCode, Json<Value>)> {
    let now = chrono::Utc::now();
    let year = params.year.unwrap_or_else(|| now.year());
    let month = params.month.unwrap_or_else(|| now.month() as i32);

    let rows = sqlx::query!(
        r#"
        SELECT
            COALESCE(category, 'Other') AS "category!",
            SUM(CASE WHEN amount > 0 THEN amount ELSE 0 END) AS spend,
            SUM(CASE WHEN amount < 0 THEN ABS(amount) ELSE 0 END) AS income
        FROM transactions
        WHERE pending = false
          AND EXTRACT(YEAR FROM date) = $1
          AND EXTRACT(MONTH FROM date) = $2
        GROUP BY COALESCE(category, 'Other')
        ORDER BY spend DESC
        "#,
        year as f64,
        month as f64,
    )
    .fetch_all(&state.db)
    .await?;

    const EXCLUDED_FROM_SPEND: &[&str] = &[
        "LOAN_PAYMENTS",
        "TRANSFER_OUT",
        "TRANSFER_IN",
    ];

    let spend_total: Decimal = rows.iter()
        .filter(|r| !EXCLUDED_FROM_SPEND.contains(&r.category.as_str()))
        .filter_map(|r| r.spend)
        .fold(Decimal::ZERO, |a, b| a + b);

    let income_total: Decimal = rows.iter()
        .filter(|r| r.category == "INCOME" || r.category == "TRANSFER_IN")
        .filter_map(|r| r.income)
        .fold(Decimal::ZERO, |a, b| a + b);

    #[derive(Serialize)]
    struct CategoryRow {
        category: String,
        total: Decimal,
        pct_of_spend: f64,
    }

    let categories: Vec<CategoryRow> = rows.into_iter()
        .filter(|r| !EXCLUDED_FROM_SPEND.contains(&r.category.as_str()))
        .filter_map(|r| {
            let total = r.spend?;
            if total == Decimal::ZERO {
                return None;
            }
            let pct = if spend_total == Decimal::ZERO {
                0.0
            } else {
                let pct_raw = (total / spend_total * Decimal::from(100)).to_string();
                let pct_f: f64 = pct_raw.parse().unwrap_or(0.0);
                (pct_f * 10.0).round() / 10.0
            };
            Some(CategoryRow { category: r.category, total, pct_of_spend: pct })
        })
        .collect();

    Ok((StatusCode::OK, Json(json!({
        "year": year,
        "month": month,
        "spend_total": spend_total,
        "income_total": income_total,
        "categories": categories,
    }))))
}

pub async fn get_trend(
    State(state): State<AppState>,
) -> AppResult<(StatusCode, Json<Value>)> {
    let rows = sqlx::query!(
        r#"
        SELECT
            EXTRACT(YEAR FROM date)::int AS "year!",
            EXTRACT(MONTH FROM date)::int AS "month!",
            SUM(CASE WHEN amount > 0 THEN amount ELSE 0 END) AS spend,
            SUM(CASE WHEN amount < 0 THEN ABS(amount) ELSE 0 END) AS income
        FROM transactions
        WHERE pending = false
          AND date >= DATE_TRUNC('month', CURRENT_DATE - INTERVAL '6 months')
        GROUP BY 1, 2
        ORDER BY 1 ASC, 2 ASC
        "#
    )
    .fetch_all(&state.db)
    .await?;

    #[derive(Serialize)]
    struct MonthRow {
        year: i32,
        month: i32,
        spend: Decimal,
        income: Decimal,
    }

    let months: Vec<MonthRow> = rows.into_iter().map(|r| MonthRow {
        year: r.year,
        month: r.month,
        spend: r.spend.unwrap_or(Decimal::ZERO),
        income: r.income.unwrap_or(Decimal::ZERO),
    }).collect();

    Ok((StatusCode::OK, Json(json!({ "months": months }))))
}

pub async fn get_daily_spend(
    State(state): State<AppState>,
    Query(params): Query<MonthParams>,
) -> AppResult<(StatusCode, Json<Value>)> {
    let now = chrono::Utc::now();
    let year = params.year.unwrap_or_else(|| now.year());
    let month = params.month.unwrap_or_else(|| now.month() as i32);

    let rows = sqlx::query!(
        r#"
        SELECT date, SUM(CASE WHEN amount > 0 THEN amount ELSE 0 END) AS daily_spend
        FROM transactions
        WHERE pending = false
          AND EXTRACT(YEAR FROM date) = $1
          AND EXTRACT(MONTH FROM date) = $2
          AND COALESCE(category, 'Other') NOT IN ('LOAN_PAYMENTS', 'TRANSFER_OUT', 'TRANSFER_IN')
        GROUP BY date ORDER BY date ASC
        "#,
        year as f64, month as f64,
    )
    .fetch_all(&state.db)
    .await?;

    let mut cumulative = Decimal::ZERO;
    let days: Vec<Value> = rows.into_iter().map(|r| {
        cumulative += r.daily_spend.unwrap_or(Decimal::ZERO);
        json!({ "date": r.date.to_string(), "cumulative": cumulative })
    }).collect();

    Ok((StatusCode::OK, Json(json!({ "year": year, "month": month, "days": days }))))
}

pub async fn get_net_worth(
    State(state): State<AppState>,
) -> AppResult<(StatusCode, Json<Value>)> {
    let row = sqlx::query!(
        r#"SELECT SUM(
            CASE WHEN type IN ('credit', 'loan') THEN -balance_current
                 ELSE balance_current
            END
        ) AS net_worth FROM accounts WHERE excluded_from_net_worth = FALSE"#
    )
    .fetch_one(&state.db)
    .await?;

    Ok((StatusCode::OK, Json(json!({ "net_worth": row.net_worth }))))
}

pub async fn get_budgets(
    State(state): State<AppState>,
) -> AppResult<(StatusCode, Json<Value>)> {
    let now = chrono::Utc::now();
    let year = now.year();
    let month = now.month() as i32;

    let rows = sqlx::query!(
        r#"
        SELECT
            b.category,
            b.monthly_limit,
            COALESCE(
                SUM(CASE WHEN t.amount > 0 AND t.pending = false
                    AND EXTRACT(YEAR FROM t.date) = $1
                    AND EXTRACT(MONTH FROM t.date) = $2
                    THEN t.amount ELSE 0 END),
                0
            ) AS spent
        FROM budget_limits b
        LEFT JOIN transactions t ON COALESCE(t.category, 'Other') = b.category
        GROUP BY b.category, b.monthly_limit
        ORDER BY b.category ASC
        "#,
        year as f64,
        month as f64,
    )
    .fetch_all(&state.db)
    .await?;

    #[derive(Serialize)]
    struct BudgetRow {
        category: String,
        monthly_limit: Decimal,
        spent: Decimal,
        remaining: Decimal,
    }

    let budgets: Vec<BudgetRow> = rows.into_iter().map(|r| {
        let spent = r.spent.unwrap_or(Decimal::ZERO);
        let remaining = r.monthly_limit - spent;
        BudgetRow { category: r.category, monthly_limit: r.monthly_limit, spent, remaining }
    }).collect();

    Ok((StatusCode::OK, Json(json!({
        "year": year,
        "month": month,
        "budgets": budgets,
    }))))
}

#[derive(Deserialize)]
pub struct SetBudgetBody {
    category: String,
    monthly_limit: Decimal,
}

pub async fn set_budget(
    State(state): State<AppState>,
    Json(body): Json<SetBudgetBody>,
) -> AppResult<(StatusCode, Json<Value>)> {
    if body.monthly_limit < Decimal::ZERO {
        return Err(crate::error::AppError::BadRequest(
            "monthly_limit must be non-negative".into(),
        ));
    }

    if body.monthly_limit == Decimal::ZERO {
        sqlx::query!(
            "DELETE FROM budget_limits WHERE category = $1",
            body.category,
        )
        .execute(&state.db)
        .await?;
    } else {
        sqlx::query!(
            r#"
            INSERT INTO budget_limits (category, monthly_limit)
            VALUES ($1, $2)
            ON CONFLICT (category) DO UPDATE SET monthly_limit = EXCLUDED.monthly_limit
            "#,
            body.category,
            body.monthly_limit,
        )
        .execute(&state.db)
        .await?;
    }

    Ok((StatusCode::OK, Json(json!({ "ok": true }))))
}
