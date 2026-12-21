-- AlterTable
ALTER TABLE "_IdeaToLabel" ADD CONSTRAINT "_IdeaToLabel_AB_pkey" PRIMARY KEY ("A", "B");

-- DropIndex
DROP INDEX "_IdeaToLabel_AB_unique";

-- AlterTable
ALTER TABLE "_IdeaWaitingIdea" ADD CONSTRAINT "_IdeaWaitingIdea_AB_pkey" PRIMARY KEY ("A", "B");

-- DropIndex
DROP INDEX "_IdeaWaitingIdea_AB_unique";

-- AlterTable
ALTER TABLE "_assigned" ADD CONSTRAINT "_assigned_AB_pkey" PRIMARY KEY ("A", "B");

-- DropIndex
DROP INDEX "_assigned_AB_unique";
