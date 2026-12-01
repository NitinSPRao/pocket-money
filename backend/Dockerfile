# Stage 1: Build
FROM rust:1.85-slim AS builder

WORKDIR /app

ENV SQLX_OFFLINE=true

# Cache dependencies separately from source
COPY Cargo.toml Cargo.lock ./
RUN mkdir src && echo "fn main() {}" > src/main.rs
RUN cargo build --release
RUN rm src/main.rs

# Build real binary
COPY src ./src
COPY .sqlx ./.sqlx
RUN touch src/main.rs && cargo build --release

# Stage 2: Runtime
FROM debian:bookworm-slim AS runtime

RUN apt-get update && apt-get install -y --no-install-recommends \
    ca-certificates \
    libssl3 \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

COPY --from=builder /app/target/release/pocket-money-api .

EXPOSE 8080

CMD ["./pocket-money-api"]
