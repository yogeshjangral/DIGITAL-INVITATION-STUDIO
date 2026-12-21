-- Apply as the schema owner to a fresh role without inherited privileges.
GRANT USAGE ON SCHEMA studio TO studio_site;
GRANT SELECT (id,name,admin) ON studio.users TO studio_site;
GRANT SELECT ON studio.schema_version,studio.guest_cards,studio.blocked_events,
  studio.hosting_orders,studio.hosting_changes TO studio_site;
GRANT SELECT,INSERT ON studio.events,studio.publication_terms,studio.publication_acceptances,
  studio.moderation,studio.replies,studio.inbox,studio.review_cases,studio.exclusive_steps,
  studio.studio_audit,studio.messages,studio.subscriptions,studio.releases,studio.referral_codes,
  studio.referrals,studio.invitation_views,studio.notifications,studio.favorites TO studio_site;
GRANT UPDATE(status,proposer,reviewer) ON studio.review_cases TO studio_site;
GRANT UPDATE(card,published,updated) ON studio.events TO studio_site;
GRANT UPDATE(status,updated) ON studio.inbox TO studio_site;
GRANT SELECT,INSERT,UPDATE,DELETE ON studio.guest_rules,studio.guest_list,studio.guest_photos,
  studio.publication_retries,studio.publication_queue TO studio_site;
GRANT UPDATE,DELETE ON studio.replies TO studio_site;
GRANT UPDATE(enabled,total) ON studio.invitation_views TO studio_site;
GRANT UPDATE(seen) ON studio.notifications TO studio_site;
GRANT DELETE ON studio.favorites,studio.events TO studio_site;
