-- AlterTable
ALTER TABLE `CompanySettings` ADD COLUMN `brandLine` VARCHAR(191) NULL,
    ADD COLUMN `footerTagline` TEXT NULL,
    ADD COLUMN `launchDate` VARCHAR(191) NULL,
    ADD COLUMN `phone` VARCHAR(191) NULL,
    ADD COLUMN `phoneHref` VARCHAR(191) NULL,
    ADD COLUMN `siteDescription` TEXT NULL,
    ADD COLUMN `websiteDisplay` VARCHAR(191) NULL,
    ADD COLUMN `websiteHref` VARCHAR(191) NULL;

-- CreateTable
CREATE TABLE `SiteContent` (
    `id` VARCHAR(191) NOT NULL,
    `key` VARCHAR(191) NOT NULL,
    `title` VARCHAR(191) NULL,
    `content` LONGTEXT NOT NULL,
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `SiteContent_key_key`(`key`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
