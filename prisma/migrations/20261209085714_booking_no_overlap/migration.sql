-- Lets a GiST index compare plain text columns with "=" alongside time ranges.
CREATE EXTENSION IF NOT EXISTS btree_gist;

-- Two active bookings for the same service may never overlap in time.
-- Ranges are half-open, so one booking may start exactly when another ends.
-- Cancelled and expired bookings are ignored, so a freed slot can be rebooked.
ALTER TABLE "Booking"
  ADD CONSTRAINT booking_no_overlap
  EXCLUDE USING gist (
    "serviceId" WITH =,
    tstzrange("startsAt", "endsAt") WITH &&
  )
  WHERE (status IN ('PENDING_PAYMENT', 'CONFIRMED'));
