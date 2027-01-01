import type { FormEntry } from "./admin-form-view.util";
import type { AdminView } from "./admin-view.util";

export const settingsViews: Record<string, AdminView> = {
  "shipping-methods": {
    form: [
      { sidebar: ["active", "sortOrder"] },
      { fields: ["title", ["code", "provider"], "description", "deliveryEstimate"], section: "معرفی" },
      { fields: [["price", "freeAbove"], "paymentMode"], section: "هزینه" },
      {
        fields: [{
          fields: [
            { component: "@/admin/shop-map/courier-map.comp.client#CourierMap", ui: "map" },
            "originLat",
            "originLng",
            "rings",
          ],
          group: "courierZones",
        }],
        section: "محدوده‌های پیک روی نقشه",
      },
      {
        fields: ["cities", ["minimumOrderAmount", "maximumOrderAmount"], "minimumItemCount"],
        section: "محدودیت‌ها",
      },
      { fields: ["trackingUrlTemplate"], section: "پیگیری مرسوله" },
    ],
    list: { columns: ["title", "active", "price", "freeAbove"], search: ["title", "code"] },
  },
  "sms-providers": {
    form: [{ sidebar: ["isActive"] }, "title", "type", "sender", "credentialsInput", "hasCredentials"],
    list: { columns: ["title", "isActive", "type"] },
  },
};

export const settingsGlobalViews: Record<string, FormEntry[]> = {
  "commerce-policy": [
    // The shop always asks the customer for a reason, so switching this off changes nothing.
    { fields: ["customerCancelUntil", { removed: ["reasonRequired"] }], group: "cancellation" },
    {
      fields: ["enabled", ["windowDays", "windowStartsAt"], "acceptedReasons", "excludedCategories", "conditionText"],
      group: "returns",
    },
    "shipping",
    { fields: ["maxQuantityPerLine", { removed: ["cartLifetimeDays"] }], group: "cart" },
    "inventory",
  ],
  "sms-settings": [
    { sidebar: ["enabled"] },
    // The component `smsCredit` shows it. As a field, every save would send the credit back that the form was opened with.
    { removed: ["credit"] },
    { fields: ["adminPhones", "dailyLimitPerPhone"], section: "گیرنده‌ها" },
    { fields: ["smsCredit", "smsTestSend"], section: "اعتبار و پیامک آزمایشی" },
    {
      // Its own label is the heading, so no section stands around it.
      fields: [
        "orderPlaced",
        "paymentConfirmed",
        "orderProcessing",
        "orderShipped",
        "orderReady",
        "orderDelivered",
        "orderCancelled",
        "orderExpired",
        "paymentNotAccepted",
        "refundIssued",
        "returnApproved",
        "returnRejected",
        "backInStock",
        "adminNewOrder",
        "adminOrderCancelled",
        "adminRefundRequired",
        "adminNewReturn",
        "adminSmsFailing",
        "adminNewInquiry",
        "adminLowStock",
      ],
      group: "events",
    },
  ],
  "store-settings": [
    { fields: ["storeName"], section: "فروشگاه" },
    { fields: [["orderNumberPrefix", "paymentTimeoutMinutes"]], section: "سفارش" },
    "tax",
    "trust",
    { removed: ["defaultSeoTitle", "defaultSeoDescription"] },
  ],
};
