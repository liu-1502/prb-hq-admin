import {
  type RouteConfig,
  index,
  layout,
  route,
} from "@react-router/dev/routes";

export default [
  route("login", "routes/login.tsx"),
  route("invite", "routes/invite.tsx"),
  route("forgot-password", "routes/forgot.tsx"),
  route("reset-password", "routes/reset.tsx"),

  layout("shell/layout.tsx", [
    index("routes/home.tsx"),

    route("outlets", "routes/outlets.tsx"),
    route("outlets/:outletId", "routes/outlet.tsx"),
    route("floor-plan", "routes/floor-plan.tsx"),

    route("menu", "routes/menu.tsx"),
    route("menu/:dishId", "routes/dish.tsx"),
    route("promotions", "routes/promotions.tsx"),
    route("discounts", "routes/discounts.tsx"),

    route("ingredients", "routes/ingredients.tsx"),
    route("stock", "routes/stock.tsx"),
    route("stock/requests", "routes/requests.tsx"),
    route("stock/history", "routes/history.tsx"),
    route("stock/opening", "routes/opening.tsx"),
    route("suppliers", "routes/suppliers.tsx"),

    route("sales", "routes/sales.tsx"),
    route("sales/voids", "routes/voids.tsx"),
    route("closes", "routes/closes.tsx"),
    route("tenders", "routes/tenders.tsx"),

    route("assistant", "routes/assistant.tsx"),
    route("assistant/activity", "routes/assistant-activity.tsx"),
    route("assistant/synonyms", "routes/synonyms.tsx"),

    route("staff", "routes/staff.tsx"),
    route("audit", "routes/audit.tsx"),
  ]),

  route("*", "routes/missing.tsx"),
] satisfies RouteConfig;
