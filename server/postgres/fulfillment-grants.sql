-- For a fresh worker login without inherited privileges. No browser role gets these grants.
GRANT USAGE ON SCHEMA studio TO studio_fulfillment;
GRANT SELECT ON studio.schema_version TO studio_fulfillment;
GRANT SELECT (id,owner,card), UPDATE(updated) ON studio.events TO studio_fulfillment;
GRANT SELECT (event) ON studio.releases TO studio_fulfillment;
GRANT SELECT, INSERT ON studio.purchase_reservations,studio.purchase_receipts,
  studio.hosting_orders,studio.hosting_changes TO studio_fulfillment;
