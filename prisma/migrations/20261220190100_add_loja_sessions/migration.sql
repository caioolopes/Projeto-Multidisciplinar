CREATE TABLE "loja_sessions" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "token" TEXT NOT NULL,
    "loja_id" UUID NOT NULL,
    "expires_at" TIMESTAMP(3) NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "loja_sessions_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "loja_sessions_loja_id_fkey" FOREIGN KEY ("loja_id") REFERENCES "lojas"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE UNIQUE INDEX "loja_sessions_token_key" ON "loja_sessions"("token");
CREATE INDEX "loja_sessions_loja_id_idx" ON "loja_sessions"("loja_id");
