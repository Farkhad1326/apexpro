export const ROLES = {
  USER: "USER",
  ADMIN: "ADMIN",
  SUPERADMIN: "SUPERADMIN",
};

export const PERMS = {
  STORE_PRODUCTS_READ: "store.products.read",
  STORE_PRODUCTS_WRITE: "store.products.write",
  STORE_ORDERS_READ: "store.orders.read",
  STORE_ORDERS_WRITE: "store.orders.write",
  STORE_REVIEWS_MODERATE: "store.reviews.moderate",

  EXERCISES_READ: "exercises.read",
  EXERCISES_WRITE: "exercises.write",

  WORKOUTS_READ: "workouts.read",
  WORKOUTS_WRITE: "workouts.write",

  // ✅ Content
  BLOG_READ: "content.blog.read",
  BLOG_WRITE: "content.blog.write",
  FAQ_READ: "content.faq.read",
  FAQ_WRITE: "content.faq.write",

  USERS_MANAGE: "users.manage", // yalnız superadmin
};

const ROLE_PERMS = {
  [ROLES.SUPERADMIN]: new Set(Object.values(PERMS)),
  [ROLES.ADMIN]: new Set([
    PERMS.STORE_PRODUCTS_READ,
    PERMS.STORE_PRODUCTS_WRITE,
    PERMS.STORE_ORDERS_READ,
    PERMS.STORE_ORDERS_WRITE,
    PERMS.STORE_REVIEWS_MODERATE,

    PERMS.EXERCISES_READ,
    PERMS.EXERCISES_WRITE,

    PERMS.WORKOUTS_READ,
    PERMS.WORKOUTS_WRITE,

    // ✅ Content
    PERMS.BLOG_READ,
    PERMS.BLOG_WRITE,
    PERMS.FAQ_READ,
    PERMS.FAQ_WRITE,
  ]),
  [ROLES.USER]: new Set([]),
};

export const can = (user, perm) => {
  const role = user?.role || ROLES.USER;
  const set = ROLE_PERMS[role] || ROLE_PERMS[ROLES.USER];
  return set.has(perm);
};
