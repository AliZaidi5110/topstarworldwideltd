CREATE EXTENSION IF NOT EXISTS btree_gist;

CREATE TYPE "Role" AS ENUM ('ADMIN', 'STAFF', 'CUSTOMER');

CREATE TYPE "BookingStatus" AS ENUM ('HELD', 'CONFIRMED', 'COMPLETED', 'CANCELLED', 'BLOCKED');

CREATE TYPE "OrderStatus" AS ENUM ('PENDING', 'PAID', 'PROCESSING', 'SHIPPED', 'READY', 'COMPLETED', 'CANCELLED', 'REFUNDED');

CREATE TYPE "Fulfilment" AS ENUM ('SHIPPING', 'PICKUP');

CREATE TYPE "LeadKind" AS ENUM ('CONTACT', 'NEWSLETTER', 'BOOKING_DROPOFF');

CREATE TABLE "User" (
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "role" "Role" NOT NULL DEFAULT 'CUSTOMER',
  "passwordHash" TEXT NOT NULL,
  "name" TEXT,
  "email" TEXT NOT NULL,
  "id" TEXT NOT NULL,
  CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "Customer" (
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "consentAt" TIMESTAMP(3),
  "source" TEXT NOT NULL DEFAULT 'website',
  "phone" TEXT,
  "name" TEXT,
  "email" TEXT NOT NULL,
  "userId" TEXT,
  "id" TEXT NOT NULL,
  CONSTRAINT "Customer_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "CustomerNote" (
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "authorId" TEXT NOT NULL,
  "body" TEXT NOT NULL,
  "customerId" TEXT NOT NULL,
  "id" TEXT NOT NULL,
  CONSTRAINT "CustomerNote_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "Tag" (
  "name" TEXT NOT NULL,
  "id" TEXT NOT NULL,
  CONSTRAINT "Tag_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "Activity" (
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "detail" TEXT,
  "kind" TEXT NOT NULL,
  "customerId" TEXT NOT NULL,
  "id" TEXT NOT NULL,
  CONSTRAINT "Activity_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "Staff" (
  "active" BOOLEAN NOT NULL DEFAULT true,
  "image" TEXT,
  "bio" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "slug" TEXT NOT NULL,
  "userId" TEXT,
  "id" TEXT NOT NULL,
  CONSTRAINT "Staff_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "WorkingHours" (
  "endMinute" INTEGER NOT NULL,
  "startMinute" INTEGER NOT NULL,
  "weekday" INTEGER NOT NULL,
  "staffId" TEXT NOT NULL,
  "id" TEXT NOT NULL,
  CONSTRAINT "WorkingHours_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "StaffException" (
  "reason" TEXT,
  "endsAt" TIMESTAMPTZ(3) NOT NULL,
  "startsAt" TIMESTAMPTZ(3) NOT NULL,
  "staffId" TEXT NOT NULL,
  "id" TEXT NOT NULL,
  CONSTRAINT "StaffException_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "ServiceCategory" (
  "name" TEXT NOT NULL,
  "id" TEXT NOT NULL,
  CONSTRAINT "ServiceCategory_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "Service" (
  "categoryId" TEXT NOT NULL,
  "active" BOOLEAN NOT NULL DEFAULT true,
  "price" INTEGER NOT NULL,
  "duration" INTEGER NOT NULL,
  "image" TEXT NOT NULL,
  "description" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "slug" TEXT NOT NULL,
  "id" TEXT NOT NULL,
  CONSTRAINT "Service_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "StaffService" (
  "serviceId" TEXT NOT NULL,
  "staffId" TEXT NOT NULL,
  CONSTRAINT "StaffService_pkey" PRIMARY KEY ("staffId", "serviceId")
);

CREATE TABLE "Appointment" (
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "notes" TEXT,
  "reminderSentAt" TIMESTAMP(3),
  "stripeSession" TEXT,
  "holdUntil" TIMESTAMPTZ(3),
  "deposit" INTEGER NOT NULL DEFAULT 0,
  "currency" TEXT NOT NULL,
  "total" INTEGER NOT NULL DEFAULT 0,
  "status" "BookingStatus" NOT NULL DEFAULT 'CONFIRMED',
  "endsAt" TIMESTAMPTZ(3) NOT NULL,
  "startsAt" TIMESTAMPTZ(3) NOT NULL,
  "customerId" TEXT,
  "staffId" TEXT NOT NULL,
  "id" TEXT NOT NULL,
  CONSTRAINT "Appointment_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "AppointmentService" (
  "price" INTEGER NOT NULL,
  "duration" INTEGER NOT NULL,
  "name" TEXT NOT NULL,
  "serviceId" TEXT NOT NULL,
  "appointmentId" TEXT NOT NULL,
  CONSTRAINT "AppointmentService_pkey" PRIMARY KEY ("appointmentId", "serviceId")
);

CREATE TABLE "ProductCategory" (
  "name" TEXT NOT NULL,
  "id" TEXT NOT NULL,
  CONSTRAINT "ProductCategory_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "Product" (
  "categoryId" TEXT NOT NULL,
  "active" BOOLEAN NOT NULL DEFAULT true,
  "images" TEXT[],
  "description" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "slug" TEXT NOT NULL,
  "id" TEXT NOT NULL,
  CONSTRAINT "Product_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "Variant" (
  "productId" TEXT NOT NULL,
  "active" BOOLEAN NOT NULL DEFAULT true,
  "lowStock" INTEGER NOT NULL DEFAULT 5,
  "reserved" INTEGER NOT NULL DEFAULT 0,
  "stock" INTEGER NOT NULL,
  "price" INTEGER NOT NULL,
  "name" TEXT NOT NULL,
  "sku" TEXT NOT NULL,
  "id" TEXT NOT NULL,
  CONSTRAINT "Variant_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "Order" (
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "stripeSession" TEXT,
  "refundNote" TEXT,
  "notes" TEXT,
  "currency" TEXT NOT NULL,
  "total" INTEGER NOT NULL,
  "shippingFee" INTEGER NOT NULL DEFAULT 0,
  "shippingAddress" JSONB,
  "fulfilment" "Fulfilment" NOT NULL,
  "status" "OrderStatus" NOT NULL DEFAULT 'PENDING',
  "customerId" TEXT NOT NULL,
  "id" TEXT NOT NULL,
  CONSTRAINT "Order_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "OrderItem" (
  "quantity" INTEGER NOT NULL,
  "price" INTEGER NOT NULL,
  "name" TEXT NOT NULL,
  "variantId" TEXT NOT NULL,
  "orderId" TEXT NOT NULL,
  CONSTRAINT "OrderItem_pkey" PRIMARY KEY ("orderId", "variantId")
);

CREATE TABLE "Payment" (
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "appointmentId" TEXT,
  "orderId" TEXT,
  "currency" TEXT NOT NULL,
  "amount" INTEGER NOT NULL,
  "stripePaymentId" TEXT NOT NULL,
  "id" TEXT NOT NULL,
  CONSTRAINT "Payment_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "WebhookEvent" (
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "type" TEXT NOT NULL,
  "id" TEXT NOT NULL,
  CONSTRAINT "WebhookEvent_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "Lead" (
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "message" TEXT,
  "kind" "LeadKind" NOT NULL,
  "customerId" TEXT NOT NULL,
  "id" TEXT NOT NULL,
  CONSTRAINT "Lead_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "EmailJob" (
  "attempts" INTEGER NOT NULL DEFAULT 0,
  "lockedUntil" TIMESTAMP(3),
  "cancelledAt" TIMESTAMP(3),
  "sentAt" TIMESTAMP(3),
  "sendAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "body" TEXT NOT NULL,
  "subject" TEXT NOT NULL,
  "recipient" TEXT NOT NULL,
  "key" TEXT NOT NULL,
  "id" TEXT NOT NULL,
  CONSTRAINT "EmailJob_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "Post" (
  "updatedAt" TIMESTAMP(3) NOT NULL,
  "publishedAt" TIMESTAMP(3),
  "body" TEXT NOT NULL,
  "title" TEXT NOT NULL,
  "slug" TEXT NOT NULL,
  "id" TEXT NOT NULL,
  CONSTRAINT "Post_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "Testimonial" (
  "published" BOOLEAN NOT NULL DEFAULT false,
  "quote" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "id" TEXT NOT NULL,
  CONSTRAINT "Testimonial_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "GalleryImage" (
  "published" BOOLEAN NOT NULL DEFAULT false,
  "alt" TEXT NOT NULL,
  "beforeImage" TEXT,
  "image" TEXT NOT NULL,
  "id" TEXT NOT NULL,
  CONSTRAINT "GalleryImage_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "Setting" (
  "value" JSONB NOT NULL,
  "key" TEXT NOT NULL,
  CONSTRAINT "Setting_pkey" PRIMARY KEY ("key")
);

CREATE TABLE "RateBucket" (
  "resetAt" TIMESTAMP(3) NOT NULL,
  "count" INTEGER NOT NULL,
  "key" TEXT NOT NULL,
  CONSTRAINT "RateBucket_pkey" PRIMARY KEY ("key")
);

CREATE TABLE "_CustomerToTag" ("A" TEXT NOT NULL, "B" TEXT NOT NULL, CONSTRAINT "_CustomerToTag_AB_pkey" PRIMARY KEY ("A","B"));

CREATE INDEX "_CustomerToTag_B_index" ON "_CustomerToTag" ("B");

ALTER TABLE "_CustomerToTag" ADD CONSTRAINT "_CustomerToTag_A_fkey" FOREIGN KEY ("A") REFERENCES "Customer"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "_CustomerToTag" ADD CONSTRAINT "_CustomerToTag_B_fkey" FOREIGN KEY ("B") REFERENCES "Tag"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE UNIQUE INDEX "User_email_key" ON "User" ("email");

CREATE UNIQUE INDEX "Customer_userId_key" ON "Customer" ("userId");

CREATE UNIQUE INDEX "Customer_email_key" ON "Customer" ("email");

CREATE UNIQUE INDEX "Tag_name_key" ON "Tag" ("name");

CREATE INDEX "Activity_customerId_createdAt_idx" ON "Activity" ("customerId", "createdAt");

CREATE UNIQUE INDEX "Staff_userId_key" ON "Staff" ("userId");

CREATE UNIQUE INDEX "Staff_slug_key" ON "Staff" ("slug");

CREATE INDEX "WorkingHours_staffId_weekday_idx" ON "WorkingHours" ("staffId", "weekday");

CREATE INDEX "StaffException_staffId_startsAt_idx" ON "StaffException" ("staffId", "startsAt");

CREATE UNIQUE INDEX "ServiceCategory_name_key" ON "ServiceCategory" ("name");

CREATE UNIQUE INDEX "Service_slug_key" ON "Service" ("slug");

CREATE UNIQUE INDEX "Appointment_stripeSession_key" ON "Appointment" ("stripeSession");

CREATE INDEX "Appointment_staffId_startsAt_idx" ON "Appointment" ("staffId", "startsAt");

CREATE INDEX "Appointment_status_startsAt_idx" ON "Appointment" ("status", "startsAt");

CREATE INDEX "Appointment_customerId_startsAt_idx" ON "Appointment" ("customerId", "startsAt");

CREATE UNIQUE INDEX "ProductCategory_name_key" ON "ProductCategory" ("name");

CREATE UNIQUE INDEX "Product_slug_key" ON "Product" ("slug");

CREATE UNIQUE INDEX "Variant_sku_key" ON "Variant" ("sku");

CREATE UNIQUE INDEX "Order_stripeSession_key" ON "Order" ("stripeSession");

CREATE INDEX "Order_status_createdAt_idx" ON "Order" ("status", "createdAt");

CREATE INDEX "Order_customerId_createdAt_idx" ON "Order" ("customerId", "createdAt");

CREATE UNIQUE INDEX "Payment_stripePaymentId_key" ON "Payment" ("stripePaymentId");

CREATE INDEX "Lead_customerId_createdAt_idx" ON "Lead" ("customerId", "createdAt");

CREATE UNIQUE INDEX "EmailJob_key_key" ON "EmailJob" ("key");

CREATE INDEX "EmailJob_sentAt_sendAt_idx" ON "EmailJob" ("sentAt", "sendAt");

CREATE UNIQUE INDEX "Post_slug_key" ON "Post" ("slug");

ALTER TABLE "Customer" ADD CONSTRAINT "Customer_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "CustomerNote" ADD CONSTRAINT "CustomerNote_customerId_fkey" FOREIGN KEY ("customerId") REFERENCES "Customer" ("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "Activity" ADD CONSTRAINT "Activity_customerId_fkey" FOREIGN KEY ("customerId") REFERENCES "Customer" ("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "Staff" ADD CONSTRAINT "Staff_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "WorkingHours" ADD CONSTRAINT "WorkingHours_staffId_fkey" FOREIGN KEY ("staffId") REFERENCES "Staff" ("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "StaffException" ADD CONSTRAINT "StaffException_staffId_fkey" FOREIGN KEY ("staffId") REFERENCES "Staff" ("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "Service" ADD CONSTRAINT "Service_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "ServiceCategory" ("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "StaffService" ADD CONSTRAINT "StaffService_staffId_fkey" FOREIGN KEY ("staffId") REFERENCES "Staff" ("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "StaffService" ADD CONSTRAINT "StaffService_serviceId_fkey" FOREIGN KEY ("serviceId") REFERENCES "Service" ("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "Appointment" ADD CONSTRAINT "Appointment_staffId_fkey" FOREIGN KEY ("staffId") REFERENCES "Staff" ("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "Appointment" ADD CONSTRAINT "Appointment_customerId_fkey" FOREIGN KEY ("customerId") REFERENCES "Customer" ("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "AppointmentService" ADD CONSTRAINT "AppointmentService_appointmentId_fkey" FOREIGN KEY ("appointmentId") REFERENCES "Appointment" ("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "AppointmentService" ADD CONSTRAINT "AppointmentService_serviceId_fkey" FOREIGN KEY ("serviceId") REFERENCES "Service" ("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "Product" ADD CONSTRAINT "Product_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "ProductCategory" ("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "Variant" ADD CONSTRAINT "Variant_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product" ("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "Order" ADD CONSTRAINT "Order_customerId_fkey" FOREIGN KEY ("customerId") REFERENCES "Customer" ("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "OrderItem" ADD CONSTRAINT "OrderItem_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "Order" ("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "OrderItem" ADD CONSTRAINT "OrderItem_variantId_fkey" FOREIGN KEY ("variantId") REFERENCES "Variant" ("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "Payment" ADD CONSTRAINT "Payment_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "Order" ("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "Payment" ADD CONSTRAINT "Payment_appointmentId_fkey" FOREIGN KEY ("appointmentId") REFERENCES "Appointment" ("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "Lead" ADD CONSTRAINT "Lead_customerId_fkey" FOREIGN KEY ("customerId") REFERENCES "Customer" ("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "Appointment" ADD CONSTRAINT appointment_dates CHECK ("startsAt" < "endsAt");

ALTER TABLE "Appointment" ADD CONSTRAINT appointment_no_overlap EXCLUDE USING gist ("staffId" WITH =, tstzrange("startsAt", "endsAt", '[)') WITH &&) WHERE ("status" IN ('HELD', 'CONFIRMED', 'COMPLETED', 'BLOCKED'));

ALTER TABLE "StaffException" ADD CONSTRAINT staff_exception_dates CHECK ("startsAt" < "endsAt");

ALTER TABLE "WorkingHours" ADD CONSTRAINT valid_staff_hours CHECK ("weekday" BETWEEN 1 AND 7 AND "startMinute" >= 0 AND "startMinute" < "endMinute" AND "endMinute" <= 1440);

ALTER TABLE "Variant" ADD CONSTRAINT variant_stock CHECK ("stock" >= 0 AND "reserved" >= 0 AND "reserved" <= "stock" AND "price" >= 0);

ALTER TABLE "Service" ADD CONSTRAINT service_values CHECK ("duration" > 0 AND "price" >= 0);

ALTER TABLE "OrderItem" ADD CONSTRAINT order_item_values CHECK ("quantity" > 0 AND "price" >= 0);

ALTER TABLE "Payment" ADD CONSTRAINT payment_target CHECK (("appointmentId" IS NULL) <> ("orderId" IS NULL));
