export interface CustomLink {
  id: string;
  venue_id: string;
  title: string;
  url: string;
  sort_order: number;
}

export interface Venue {
  id: string;
  user_id: string;
  slug: string;
  name: string;
  description: string | null;
  avatar_url: string | null;
  link_2gis: string | null;
  link_instagram: string | null;
  link_yandex: string | null;
  link_google: string | null;
  wifi_ssid: string | null;
  wifi_password: string | null;
}

export interface VenueWithLinks extends Venue {
  custom_links: CustomLink[];
}
