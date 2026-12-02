-- CreateTable
CREATE TABLE `alert_channels` (
    `id` CHAR(25) NOT NULL,
    `user_id` CHAR(25) NOT NULL,
    `type` ENUM('email', 'telegram', 'discord') NOT NULL,
    `target_enc` TEXT NOT NULL,
    `is_enabled` BOOLEAN NOT NULL DEFAULT true,
    `verified_at` DATETIME(3) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `alert_channels_user_id_idx`(`user_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `alert_events` (
    `id` CHAR(25) NOT NULL,
    `incident_id` CHAR(25) NOT NULL,
    `channel_id` CHAR(25) NOT NULL,
    `kind` ENUM('down', 'up', 'ssl', 'deploy_failed') NOT NULL,
    `sent_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `success` BOOLEAN NOT NULL,
    `error` VARCHAR(255) NULL,

    INDEX `alert_events_channel_id_sent_at_idx`(`channel_id`, `sent_at`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `status_pages` (
    `id` CHAR(25) NOT NULL,
    `user_id` CHAR(25) NOT NULL,
    `slug` VARCHAR(60) NOT NULL,
    `title` VARCHAR(120) NOT NULL,
    `logo_url` VARCHAR(500) NULL,
    `is_public` BOOLEAN NOT NULL DEFAULT true,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `status_pages_slug_key`(`slug`),
    INDEX `status_pages_user_id_idx`(`user_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `status_page_monitors` (
    `status_page_id` CHAR(25) NOT NULL,
    `monitor_id` CHAR(25) NOT NULL,
    `display_name` VARCHAR(120) NOT NULL,
    `sort_order` INTEGER NOT NULL DEFAULT 0,

    PRIMARY KEY (`status_page_id`, `monitor_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `alert_channels` ADD CONSTRAINT `alert_channels_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `alert_events` ADD CONSTRAINT `alert_events_incident_id_fkey` FOREIGN KEY (`incident_id`) REFERENCES `incidents`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `alert_events` ADD CONSTRAINT `alert_events_channel_id_fkey` FOREIGN KEY (`channel_id`) REFERENCES `alert_channels`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `status_pages` ADD CONSTRAINT `status_pages_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `status_page_monitors` ADD CONSTRAINT `status_page_monitors_status_page_id_fkey` FOREIGN KEY (`status_page_id`) REFERENCES `status_pages`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `status_page_monitors` ADD CONSTRAINT `status_page_monitors_monitor_id_fkey` FOREIGN KEY (`monitor_id`) REFERENCES `monitors`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

