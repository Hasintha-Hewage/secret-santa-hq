export type EventStatus = "DRAFT" | "SHUFFLED" | "REVEALED";

export type ThemeId =
  | "CLASSIC_CHRISTMAS"
  | "WINTER_WONDERLAND"
  | "DARK_ELF";

export interface User {
  id: string;
  email: string;
  name: string;
  avatar_url: string | null;
  auth_provider: "email" | "google" | "google_demo";
  created_at: string;
}

export interface UserSettings {
  user_id: string;
  theme: ThemeId;
  snow_enabled: boolean;
  sound_effects: boolean;
  funny_mode: boolean;
  notify_on_acknowledge: boolean;
}

export interface WishlistItem {
  id: string;
  title: string;
  url?: string;
  notes?: string;
  priority?: "high" | "medium" | "low";
}

export interface SantaEvent {
  id: string;
  organizer_id: string;
  title: string;
  budget: string | null;
  exchange_date: string | null;
  custom_note: string | null;
  status: EventStatus;
  created_at: string;
  shuffled_at: string | null;
  revealed_at: string | null;
}

/**
 * Organizer-safe participant projection.
 * Strictly NEVER includes assigned_to_id or access_token.
 */
export interface OrganizerParticipantView {
  id: string;
  event_id: string;
  name: string;
  email: string;
  has_wishlist: boolean;
  wishlist_count: number;
  /** Only populated while event is in DRAFT so organizer can enter/edit initial wishes */
  initial_wishlist?: WishlistItem[];
  acknowledged: boolean;
  acknowledged_at: string | null;
  last_emailed_at: string | null;
  created_at: string;
}

export interface ExclusionRule {
  id: string;
  event_id: string;
  participant_a_id: string;
  participant_b_id: string;
  participant_a_name?: string;
  participant_b_name?: string;
  mutual: boolean;
}

export interface RevealedPairing {
  giver_id: string;
  giver_name: string;
  giver_email: string;
  receiver_id: string;
  receiver_name: string;
  receiver_email: string;
  acknowledged: boolean;
  receiver_wishlist_count: number;
}

export interface EventNotification {
  id: string;
  event_id: string;
  organizer_id: string;
  type: "ACKNOWLEDGE" | "SHUFFLE" | "REVEAL" | "WISHLIST";
  message: string;
  read: boolean;
  created_at: string;
}

export interface AnonymousMessage {
  id: string;
  event_id: string;
  recipient_id: string;
  sender_role: "SANTA" | "GIFTEE";
  body: string;
  created_at: string;
}

export interface DispatchedEmail {
  id: string;
  event_id: string | null;
  to_email: string;
  to_name: string;
  subject: string;
  html: string;
  text_body: string;
  mode: "RESEND" | "LOCAL_OUTBOX";
  status: "SENT" | "FAILED";
  error_message: string | null;
  created_at: string;
}

export interface ParticipantPortalData {
  event: {
    id: string;
    title: string;
    budget: string | null;
    exchange_date: string | null;
    custom_note: string | null;
    status: EventStatus;
    organizer_name: string;
  };
  me: {
    id: string;
    name: string;
    email: string;
    acknowledged: boolean;
    acknowledged_at: string | null;
    wishlist: WishlistItem[];
    avoid_notes: string;
  };
  assigned_recipient: {
    id: string;
    name: string;
    wishlist: WishlistItem[];
    avoid_notes: string;
    updated_at: string | null;
  } | null;
  /** Questions from my Secret Santa (where I am the giftee) */
  messages_from_my_santa: AnonymousMessage[];
  /** Anonymous Q&A with my assigned recipient (where I am the Santa) */
  messages_with_my_giftee: AnonymousMessage[];
}
