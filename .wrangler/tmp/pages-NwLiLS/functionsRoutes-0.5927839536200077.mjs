import { onRequestOptions as __api_chat_ts_onRequestOptions } from "C:\\Users\\G\\repos\\xp-replica\\functions\\api\\chat.ts"
import { onRequestPost as __api_chat_ts_onRequestPost } from "C:\\Users\\G\\repos\\xp-replica\\functions\\api\\chat.ts"
import { onRequestOptions as __api_contact_ts_onRequestOptions } from "C:\\Users\\G\\repos\\xp-replica\\functions\\api\\contact.ts"
import { onRequestPost as __api_contact_ts_onRequestPost } from "C:\\Users\\G\\repos\\xp-replica\\functions\\api\\contact.ts"
import { onRequestGet as __api_health_ts_onRequestGet } from "C:\\Users\\G\\repos\\xp-replica\\functions\\api\\health.ts"
import { onRequestGet as __api_youtube_ts_onRequestGet } from "C:\\Users\\G\\repos\\xp-replica\\functions\\api\\youtube.ts"
import { onRequestGet as __api_youtube_views_ts_onRequestGet } from "C:\\Users\\G\\repos\\xp-replica\\functions\\api\\youtube-views.ts"

export const routes = [
    {
      routePath: "/api/chat",
      mountPath: "/api",
      method: "OPTIONS",
      middlewares: [],
      modules: [__api_chat_ts_onRequestOptions],
    },
  {
      routePath: "/api/chat",
      mountPath: "/api",
      method: "POST",
      middlewares: [],
      modules: [__api_chat_ts_onRequestPost],
    },
  {
      routePath: "/api/contact",
      mountPath: "/api",
      method: "OPTIONS",
      middlewares: [],
      modules: [__api_contact_ts_onRequestOptions],
    },
  {
      routePath: "/api/contact",
      mountPath: "/api",
      method: "POST",
      middlewares: [],
      modules: [__api_contact_ts_onRequestPost],
    },
  {
      routePath: "/api/health",
      mountPath: "/api",
      method: "GET",
      middlewares: [],
      modules: [__api_health_ts_onRequestGet],
    },
  {
      routePath: "/api/youtube",
      mountPath: "/api",
      method: "GET",
      middlewares: [],
      modules: [__api_youtube_ts_onRequestGet],
    },
  {
      routePath: "/api/youtube-views",
      mountPath: "/api",
      method: "GET",
      middlewares: [],
      modules: [__api_youtube_views_ts_onRequestGet],
    },
  ]