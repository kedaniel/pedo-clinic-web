# Roles rulings

Status: **Open**. No clinic roles exist yet. The requirements session (`grill-me`) decides who the users are,
what each can see and do, and how scope is enforced. Until then every route is either public or signed-in
(`apps/backend/src/lib/permissions/gates.ts`), and nobody can create invites except the seed and tests.
