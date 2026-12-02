-- AlterTable
ALTER TABLE `integrations` MODIFY `provider` ENUM('vercel', 'netlify', 'railway', 'github') NOT NULL;

-- CreateTable
CREATE TABLE `password_reset_tokens` (
    `id` CHAR(25) NOT NULL,
    `user_id` CHAR(25) NOT NULL,
    `token_hash` CHAR(64) NOT NULL,
    `expires_at` DATETIME(3) NOT NULL,
    `used_at` DATETIME(3) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `password_reset_tokens_token_hash_key`(`token_hash`),
    INDEX `password_reset_tokens_user_id_idx`(`user_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `check_daily_stats` (
    `monitor_id` CHAR(25) NOT NULL,
    `day` DATE NOT NULL,
    `total` INTEGER NOT NULL,
    `failed` INTEGER NOT NULL,
    `avg_ms` INTEGER NULL,
    `p95_ms` INTEGER NULL,
    `uptime_pct` DECIMAL(6, 3) NOT NULL,

    PRIMARY KEY (`monitor_id`, `day`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `password_reset_tokens` ADD CONSTRAINT `password_reset_tokens_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `check_daily_stats` ADD CONSTRAINT `check_daily_stats_monitor_id_fkey` FOREIGN KEY (`monitor_id`) REFERENCES `monitors`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

