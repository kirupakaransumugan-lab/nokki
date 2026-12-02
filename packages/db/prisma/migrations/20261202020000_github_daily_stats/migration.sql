-- CreateTable
CREATE TABLE `github_daily_stats` (
    `user_id` CHAR(25) NOT NULL,
    `day` DATE NOT NULL,
    `pull_requests` INTEGER NOT NULL DEFAULT 0,
    `code_reviews` INTEGER NOT NULL DEFAULT 0,

    PRIMARY KEY (`user_id`, `day`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `github_daily_stats` ADD CONSTRAINT `github_daily_stats_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
