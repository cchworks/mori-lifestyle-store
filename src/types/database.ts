export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "17.2"
  }
  public: {
    Tables: {
      addresses: {
        Row: {
          address_line1: string
          address_line2: string | null
          city: string
          created_at: string
          district: string
          id: string
          is_default: boolean
          phone: string
          postal_code: string
          recipient_name: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          address_line1: string
          address_line2?: string | null
          city: string
          created_at?: string
          district: string
          id?: string
          is_default?: boolean
          phone: string
          postal_code: string
          recipient_name: string
          updated_at?: string
          user_id: string
        }
        Update: {
          address_line1?: string
          address_line2?: string | null
          city?: string
          created_at?: string
          district?: string
          id?: string
          is_default?: boolean
          phone?: string
          postal_code?: string
          recipient_name?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "addresses_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      categories: {
        Row: {
          created_at: string
          description: string | null
          icon_key: string
          id: string
          is_active: boolean
          name: string
          name_jp: string
          slug: string
          sort_order: number
          tint: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          icon_key: string
          id?: string
          is_active?: boolean
          name: string
          name_jp?: string
          slug: string
          sort_order?: number
          tint: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          icon_key?: string
          id?: string
          is_active?: boolean
          name?: string
          name_jp?: string
          slug?: string
          sort_order?: number
          tint?: string
          updated_at?: string
        }
        Relationships: []
      }
      coupons: {
        Row: {
          code: string
          created_at: string
          description: string | null
          discount_type: Database["public"]["Enums"]["discount_type"]
          discount_value: number
          ends_at: string | null
          id: string
          is_active: boolean
          max_discount_amount: number | null
          min_subtotal: number
          per_user_limit: number
          starts_at: string | null
          updated_at: string
          usage_count: number
          usage_limit: number | null
        }
        ComputedFields: never
        Insert: {
          code: string
          created_at?: string
          description?: string | null
          discount_type: Database["public"]["Enums"]["discount_type"]
          discount_value: number
          ends_at?: string | null
          id?: string
          is_active?: boolean
          max_discount_amount?: number | null
          min_subtotal?: number
          per_user_limit?: number
          starts_at?: string | null
          updated_at?: string
          usage_count?: number
          usage_limit?: number | null
        }
        Update: {
          code?: string
          created_at?: string
          description?: string | null
          discount_type?: Database["public"]["Enums"]["discount_type"]
          discount_value?: number
          ends_at?: string | null
          id?: string
          is_active?: boolean
          max_discount_amount?: number | null
          min_subtotal?: number
          per_user_limit?: number
          starts_at?: string | null
          updated_at?: string
          usage_count?: number
          usage_limit?: number | null
        }
        Relationships: []
      }
      inventory_adjustments: {
        Row: {
          created_at: string
          created_by: string | null
          delta: number
          id: number
          note: string | null
          order_id: string | null
          reason: Database["public"]["Enums"]["inventory_reason"]
          variant_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          delta: number
          id?: never
          note?: string | null
          order_id?: string | null
          reason: Database["public"]["Enums"]["inventory_reason"]
          variant_id: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          delta?: number
          id?: never
          note?: string | null
          order_id?: string | null
          reason?: Database["public"]["Enums"]["inventory_reason"]
          variant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "inventory_adjustments_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inventory_adjustments_variant_id_fkey"
            columns: ["variant_id"]
            isOneToOne: false
            referencedRelation: "product_variants"
            referencedColumns: ["id"]
          },
        ]
      }
      order_items: {
        Row: {
          id: string
          line_total: number
          media: NonNullable<Json>
          order_id: string
          product_id: string
          product_name: string
          product_slug: string
          quantity: number
          sku: string
          unit_price: number
          variant_id: string
          variant_name: string | null
        }
        ComputedFields: never
        Insert: {
          id?: string
          line_total: number
          media: NonNullable<Json>
          order_id: string
          product_id: string
          product_name: string
          product_slug: string
          quantity: number
          sku: string
          unit_price: number
          variant_id: string
          variant_name?: string | null
        }
        Update: {
          id?: string
          line_total?: number
          media?: NonNullable<Json>
          order_id?: string
          product_id?: string
          product_name?: string
          product_slug?: string
          quantity?: number
          sku?: string
          unit_price?: number
          variant_id?: string
          variant_name?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "order_items_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_items_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_items_variant_id_fkey"
            columns: ["variant_id"]
            isOneToOne: false
            referencedRelation: "product_variants"
            referencedColumns: ["id"]
          },
        ]
      }
      order_status_history: {
        Row: {
          changed_by: string | null
          created_at: string
          from_status: Database["public"]["Enums"]["order_status"] | null
          id: number
          note: string | null
          order_id: string
          to_status: Database["public"]["Enums"]["order_status"]
        }
        ComputedFields: never
        Insert: {
          changed_by?: string | null
          created_at?: string
          from_status?: Database["public"]["Enums"]["order_status"] | null
          id?: never
          note?: string | null
          order_id: string
          to_status: Database["public"]["Enums"]["order_status"]
        }
        Update: {
          changed_by?: string | null
          created_at?: string
          from_status?: Database["public"]["Enums"]["order_status"] | null
          id?: never
          note?: string | null
          order_id?: string
          to_status?: Database["public"]["Enums"]["order_status"]
        }
        Relationships: [
          {
            foreignKeyName: "order_status_history_changed_by_fkey"
            columns: ["changed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_status_history_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      orders: {
        Row: {
          cancel_reason: string | null
          cancelled_at: string | null
          contact_email: string | null
          coupon_code: string | null
          coupon_id: string | null
          created_at: string
          currency: string
          customer_note: string | null
          delivered_at: string | null
          discount_total: number
          expires_at: string
          id: string
          order_number: string
          paid_at: string | null
          payment_reference: string | null
          refunded_at: string | null
          shipped_at: string | null
          shipping_address: NonNullable<Json>
          shipping_fee: number
          shipping_method: Database["public"]["Enums"]["shipping_method"]
          status: Database["public"]["Enums"]["order_status"]
          subtotal: number
          total: number
          tracking_number: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          cancel_reason?: string | null
          cancelled_at?: string | null
          contact_email?: string | null
          coupon_code?: string | null
          coupon_id?: string | null
          created_at?: string
          currency?: string
          customer_note?: string | null
          delivered_at?: string | null
          discount_total?: number
          expires_at: string
          id?: string
          order_number: string
          paid_at?: string | null
          payment_reference?: string | null
          refunded_at?: string | null
          shipped_at?: string | null
          shipping_address: NonNullable<Json>
          shipping_fee: number
          shipping_method: Database["public"]["Enums"]["shipping_method"]
          status?: Database["public"]["Enums"]["order_status"]
          subtotal: number
          total: number
          tracking_number?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          cancel_reason?: string | null
          cancelled_at?: string | null
          contact_email?: string | null
          coupon_code?: string | null
          coupon_id?: string | null
          created_at?: string
          currency?: string
          customer_note?: string | null
          delivered_at?: string | null
          discount_total?: number
          expires_at?: string
          id?: string
          order_number?: string
          paid_at?: string | null
          payment_reference?: string | null
          refunded_at?: string | null
          shipped_at?: string | null
          shipping_address?: NonNullable<Json>
          shipping_fee?: number
          shipping_method?: Database["public"]["Enums"]["shipping_method"]
          status?: Database["public"]["Enums"]["order_status"]
          subtotal?: number
          total?: number
          tracking_number?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "orders_coupon_id_fkey"
            columns: ["coupon_id"]
            isOneToOne: false
            referencedRelation: "coupons"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orders_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      product_images: {
        Row: {
          alt_text: string
          created_at: string
          height: number | null
          id: string
          product_id: string
          sort_order: number
          storage_path: string
          width: number | null
        }
        ComputedFields: never
        Insert: {
          alt_text: string
          created_at?: string
          height?: number | null
          id?: string
          product_id: string
          sort_order?: number
          storage_path: string
          width?: number | null
        }
        Update: {
          alt_text?: string
          created_at?: string
          height?: number | null
          id?: string
          product_id?: string
          sort_order?: number
          storage_path?: string
          width?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "product_images_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      product_variants: {
        Row: {
          compare_at_price: number | null
          created_at: string
          id: string
          is_active: boolean
          is_default: boolean
          name: string
          price: number
          product_id: string
          sku: string
          sort_order: number
          stock_quantity: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          compare_at_price?: number | null
          created_at?: string
          id?: string
          is_active?: boolean
          is_default?: boolean
          name: string
          price: number
          product_id: string
          sku: string
          sort_order?: number
          stock_quantity?: number
          updated_at?: string
        }
        Update: {
          compare_at_price?: number | null
          created_at?: string
          id?: string
          is_active?: boolean
          is_default?: boolean
          name?: string
          price?: number
          product_id?: string
          sku?: string
          sort_order?: number
          stock_quantity?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "product_variants_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      products: {
        Row: {
          art: NonNullable<Json>
          avg_rating: number
          category_id: string
          created_at: string
          description: string | null
          featured_rank: number | null
          features: string[]
          id: string
          name: string
          option_name: string | null
          published_at: string | null
          review_count: number
          short_description: string | null
          slug: string
          sold_count: number
          specs: NonNullable<Json>
          status: Database["public"]["Enums"]["product_status"]
          tags: string[]
          tint: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          art: NonNullable<Json>
          avg_rating?: number
          category_id: string
          created_at?: string
          description?: string | null
          featured_rank?: number | null
          features?: string[]
          id?: string
          name: string
          option_name?: string | null
          published_at?: string | null
          review_count?: number
          short_description?: string | null
          slug: string
          sold_count?: number
          specs?: NonNullable<Json>
          status?: Database["public"]["Enums"]["product_status"]
          tags?: string[]
          tint: string
          updated_at?: string
        }
        Update: {
          art?: NonNullable<Json>
          avg_rating?: number
          category_id?: string
          created_at?: string
          description?: string | null
          featured_rank?: number | null
          features?: string[]
          id?: string
          name?: string
          option_name?: string | null
          published_at?: string | null
          review_count?: number
          short_description?: string | null
          slug?: string
          sold_count?: number
          specs?: NonNullable<Json>
          status?: Database["public"]["Enums"]["product_status"]
          tags?: string[]
          tint?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "products_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string
          display_name: string
          id: string
          phone: string | null
          role: Database["public"]["Enums"]["user_role"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          created_at?: string
          display_name: string
          id: string
          phone?: string | null
          role?: Database["public"]["Enums"]["user_role"]
          updated_at?: string
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          display_name?: string
          id?: string
          phone?: string | null
          role?: Database["public"]["Enums"]["user_role"]
          updated_at?: string
        }
        Relationships: []
      }
      wishlist_items: {
        Row: {
          created_at: string
          product_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          product_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          product_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "wishlist_items_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "wishlist_items_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      admin_adjust_inventory: {
        Args: {
          p_note?: string
          p_quantity: number
          p_reason: Database["public"]["Enums"]["inventory_reason"]
          p_variant_id: string
        }
        Returns: number
      }
      admin_dashboard: { Args: { p_days?: number }; Returns: Json }
      admin_delete_category: {
        Args: { p_category_id: string }
        Returns: undefined
      }
      admin_delete_coupon: { Args: { p_coupon_id: string }; Returns: undefined }
      admin_delete_product: {
        Args: { p_product_id: string }
        Returns: string[]
      }
      admin_get_user: {
        Args: { p_user_id: string }
        Returns: {
          created_at: string
          display_name: string
          email: string
          email_confirmed: boolean
          id: string
          last_sign_in_at: string
          order_count: number
          phone: string
          role: Database["public"]["Enums"]["user_role"]
          total_spent: number
        }[]
      }
      admin_list_users: {
        Args: {
          p_limit?: number
          p_offset?: number
          p_query?: string
          p_role?: Database["public"]["Enums"]["user_role"]
        }
        Returns: {
          created_at: string
          display_name: string
          email: string
          email_confirmed: boolean
          id: string
          last_sign_in_at: string
          order_count: number
          phone: string
          role: Database["public"]["Enums"]["user_role"]
          total_count: number
          total_spent: number
        }[]
      }
      admin_reorder_categories: {
        Args: { p_ids: string[] }
        Returns: undefined
      }
      admin_save_category: {
        Args: { p_category: Json; p_category_id: string }
        Returns: string
      }
      admin_save_coupon: {
        Args: { p_coupon: Json; p_coupon_id: string }
        Returns: string
      }
      admin_save_product: {
        Args: { p_product: Json; p_product_id: string; p_variants: Json }
        Returns: string
      }
      admin_set_product_status: {
        Args: {
          p_product_id: string
          p_status: Database["public"]["Enums"]["product_status"]
        }
        Returns: undefined
      }
      admin_set_tracking_number: {
        Args: { p_order_id: string; p_tracking: string }
        Returns: undefined
      }
      admin_set_user_role: {
        Args: {
          p_role: Database["public"]["Enums"]["user_role"]
          p_user_id: string
        }
        Returns: Database["public"]["Enums"]["user_role"]
      }
      admin_update_order_status: {
        Args: {
          p_note?: string
          p_order_id: string
          p_status: Database["public"]["Enums"]["order_status"]
          p_tracking?: string
        }
        Returns: Database["public"]["Enums"]["order_status"]
      }
      cancel_order: { Args: { p_order_id: string }; Returns: Json }
      expire_pending_orders: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      is_admin: { Args: Record<PropertyKey, never>; Returns: boolean }
      pay_order_simulated: {
        Args: { p_order_id: string; p_succeed: boolean }
        Returns: Json
      }
      place_order: {
        Args: {
          p_address_id?: string
          p_coupon_code?: string
          p_items: Json
          p_note?: string
          p_pickup?: Json
          p_shipping_method: Database["public"]["Enums"]["shipping_method"]
        }
        Returns: Json
      }
      quote_checkout: {
        Args: {
          p_coupon_code?: string
          p_items: Json
          p_shipping_method?: Database["public"]["Enums"]["shipping_method"]
        }
        Returns: Json
      }
    }
    Enums: {
      discount_type: "percentage" | "fixed_amount"
      inventory_reason:
        | "restock"
        | "manual_correction"
        | "damaged"
        | "order_placed"
        | "order_cancelled"
        | "order_refunded"
      order_status:
        | "pending_payment"
        | "paid"
        | "processing"
        | "shipped"
        | "delivered"
        | "cancelled"
        | "refunded"
      product_status: "draft" | "active" | "archived"
      shipping_method: "home_delivery" | "convenience_store"
      user_role: "customer" | "admin"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      discount_type: ["percentage", "fixed_amount"],
      inventory_reason: [
        "restock",
        "manual_correction",
        "damaged",
        "order_placed",
        "order_cancelled",
        "order_refunded",
      ],
      order_status: [
        "pending_payment",
        "paid",
        "processing",
        "shipped",
        "delivered",
        "cancelled",
        "refunded",
      ],
      product_status: ["draft", "active", "archived"],
      shipping_method: ["home_delivery", "convenience_store"],
      user_role: ["customer", "admin"],
    },
  },
} as const
