-- CreateTable
CREATE TABLE "UserRatedIdeasFilterGroup" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "filters" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "UserRatedIdeasFilterGroup_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "UserRatedIdeasFilterGroup_userId_idx" ON "UserRatedIdeasFilterGroup"("userId");

-- AddForeignKey
ALTER TABLE "UserRatedIdeasFilterGroup" ADD CONSTRAINT "UserRatedIdeasFilterGroup_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

