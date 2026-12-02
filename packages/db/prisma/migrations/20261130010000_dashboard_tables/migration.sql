-- CreateTable
CREATE TABLE `integrations` (
    `id` CHAR(25) NOT NULL,
    `user_id` CHAR(25) NOT NULL,
    `provider` ENUM('vercel', 'netlify', 'railway') NOT NULL,
    `token_enc` TEXT NOT NULL,
    `team_id` VARCHAR(100) NULL,
    `status` ENUM('active', 'error', 'revoked') NOT NULL DEFAULT 'active',
    `last_synced_at` DATETIME(3) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `integrations_user_id_provider_team_id_key`(`user_id`, `provider`, `team_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `repositories` (
    `id` CHAR(25) NOT NULL,
    `user_id` CHAR(25) NOT NULL,
    `github_id` BIGINT NOT NULL,
    `full_name` VARCHAR(200) NOT NULL,
    `description` TEXT NULL,
    `language` VARCHAR(50) NULL,
    `stars` INTEGER NOT NULL DEFAULT 0,
    `open_issues` INTEGER NOT NULL DEFAULT 0,
    `is_private` BOOLEAN NOT NULL DEFAULT false,
    `default_branch` VARCHAR(100) NOT NULL DEFAULT 'main',
    `pushed_at` DATETIME(3) NULL,
    `is_pinned` BOOLEAN NOT NULL DEFAULT false,
    `html_url` VARCHAR(500) NOT NULL,

    INDEX `repositories_user_id_pushed_at_idx`(`user_id`, `pushed_at`),
    UNIQUE INDEX `repositories_user_id_github_id_key`(`user_id`, `github_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `commit_daily_stats` (
    `repository_id` CHAR(25) NOT NULL,
    `day` DATE NOT NULL,
    `commits` INTEGER NOT NULL,

    PRIMARY KEY (`repository_id`, `day`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `deploy_projects` (
    `id` CHAR(25) NOT NULL,
    `integration_id` CHAR(25) NOT NULL,
    `external_id` VARCHAR(100) NOT NULL,
    `name` VARCHAR(150) NOT NULL,
    `repository_id` CHAR(25) NULL,
    `production_url` VARCHAR(500) NULL,

    UNIQUE INDEX `deploy_projects_integration_id_external_id_key`(`integration_id`, `external_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `deployments` (
    `id` CHAR(25) NOT NULL,
    `project_id` CHAR(25) NOT NULL,
    `external_id` VARCHAR(100) NOT NULL,
    `environment` ENUM('production', 'preview') NOT NULL,
    `status` ENUM('queued', 'building', 'ready', 'error', 'canceled') NOT NULL,
    `branch` VARCHAR(200) NOT NULL,
    `commit_sha` CHAR(40) NULL,
    `commit_message` VARCHAR(300) NULL,
    `url` VARCHAR(500) NULL,
    `build_ms` INTEGER NULL,
    `created_at` DATETIME(3) NOT NULL,
    `ready_at` DATETIME(3) NULL,

    UNIQUE INDEX `deployments_external_id_key`(`external_id`),
    INDEX `deployments_project_id_created_at_idx`(`project_id`, `created_at`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `monitors` (
    `id` CHAR(25) NOT NULL,
    `user_id` CHAR(25) NOT NULL,
    `name` VARCHAR(120) NOT NULL,
    `url` VARCHAR(500) NOT NULL,
    `method` ENUM('GET', 'HEAD', 'POST') NOT NULL DEFAULT 'GET',
    `interval_sec` INTEGER NOT NULL DEFAULT 300,
    `timeout_ms` INTEGER NOT NULL DEFAULT 10000,
    `expected_status` SMALLINT NOT NULL DEFAULT 200,
    `keyword` VARCHAR(200) NULL,
    `status` ENUM('up', 'down', 'degraded', 'paused', 'pending') NOT NULL DEFAULT 'pending',
    `last_checked_at` DATETIME(3) NULL,
    `ssl_expires_at` DATETIME(3) NULL,
    `deploy_project_id` CHAR(25) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `monitors_user_id_idx`(`user_id`),
    INDEX `monitors_status_last_checked_at_idx`(`status`, `last_checked_at`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `checks` (
    `id` BIGINT NOT NULL AUTO_INCREMENT,
    `monitor_id` CHAR(25) NOT NULL,
    `ok` BOOLEAN NOT NULL,
    `status_code` SMALLINT NULL,
    `response_ms` INTEGER NULL,
    `error` VARCHAR(255) NULL,
    `region` VARCHAR(20) NOT NULL DEFAULT 'local',
    `checked_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `checks_monitor_id_checked_at_idx`(`monitor_id`, `checked_at`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `incidents` (
    `id` CHAR(25) NOT NULL,
    `monitor_id` CHAR(25) NOT NULL,
    `started_at` DATETIME(3) NOT NULL,
    `resolved_at` DATETIME(3) NULL,
    `cause` VARCHAR(255) NOT NULL,
    `summary` TEXT NULL,

    INDEX `incidents_monitor_id_started_at_idx`(`monitor_id`, `started_at`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `tasks` (
    `id` CHAR(25) NOT NULL,
    `user_id` CHAR(25) NOT NULL,
    `title` VARCHAR(250) NOT NULL,
    `notes` TEXT NULL,
    `is_done` BOOLEAN NOT NULL DEFAULT false,
    `priority` ENUM('low', 'medium', 'high') NOT NULL DEFAULT 'medium',
    `due_date` DATE NULL,
    `repository_id` CHAR(25) NULL,
    `deployment_id` CHAR(25) NULL,
    `incident_id` CHAR(25) NULL,
    `github_issue_url` VARCHAR(500) NULL,
    `sort_order` INTEGER NOT NULL DEFAULT 0,
    `completed_at` DATETIME(3) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `tasks_user_id_is_done_due_date_idx`(`user_id`, `is_done`, `due_date`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `integrations` ADD CONSTRAINT `integrations_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `repositories` ADD CONSTRAINT `repositories_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `commit_daily_stats` ADD CONSTRAINT `commit_daily_stats_repository_id_fkey` FOREIGN KEY (`repository_id`) REFERENCES `repositories`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `deploy_projects` ADD CONSTRAINT `deploy_projects_integration_id_fkey` FOREIGN KEY (`integration_id`) REFERENCES `integrations`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `deploy_projects` ADD CONSTRAINT `deploy_projects_repository_id_fkey` FOREIGN KEY (`repository_id`) REFERENCES `repositories`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `deployments` ADD CONSTRAINT `deployments_project_id_fkey` FOREIGN KEY (`project_id`) REFERENCES `deploy_projects`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `monitors` ADD CONSTRAINT `monitors_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `monitors` ADD CONSTRAINT `monitors_deploy_project_id_fkey` FOREIGN KEY (`deploy_project_id`) REFERENCES `deploy_projects`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `checks` ADD CONSTRAINT `checks_monitor_id_fkey` FOREIGN KEY (`monitor_id`) REFERENCES `monitors`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `incidents` ADD CONSTRAINT `incidents_monitor_id_fkey` FOREIGN KEY (`monitor_id`) REFERENCES `monitors`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `tasks` ADD CONSTRAINT `tasks_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `tasks` ADD CONSTRAINT `tasks_repository_id_fkey` FOREIGN KEY (`repository_id`) REFERENCES `repositories`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `tasks` ADD CONSTRAINT `tasks_deployment_id_fkey` FOREIGN KEY (`deployment_id`) REFERENCES `deployments`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `tasks` ADD CONSTRAINT `tasks_incident_id_fkey` FOREIGN KEY (`incident_id`) REFERENCES `incidents`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

