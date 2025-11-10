export type IStatistic = ClientStatistic | AdminStatistic;

export interface ClientStatistic {
  metadata: {
    role: "client";
    key: string;
    client_id: string;
    user_id?: string;
    start_date?: Date;
    end_date?: Date;
    labels?: string[];
  };
  data: {
    count: {
      fulfilled_orders: number; // number of fulfilled orders (the ones with sent warehouse payments);
      draft_orders: number;
      pending_orders: number;
      problem_orders: number;
      in_progress_orders: number;
      awaiting_transfer_orders: number;
      awaiting_pickup_orders: number;
      cancelled_orders: number;
      refused_orders: number;
      active_orders: number; // number of orders (pending, awating transfer, problem, in progress)
      completion_rate_orders: number; // fulfilled orders count / (cancelled + fulfilled + draft)
    };
    capital: {
      net: number;
      gross: number;
    };
    previous_counts?: {
      start_date: Date;
      end_date: Date;
      label?: string;
      fulfilled_orders: number;
      active_orders: number;
      cancelled_orders: number;
      refused_orders: number;
      completion_rate_orders: number;
    }[];
    previous_capitals?: { start_date: Date; end_date: Date; label?: string; net: number; gross: number }[];
  };
  timestamps: { created: Date; expires_at?: Date };
}

export interface AdminStatistic {
  metadata: {
    role: "admin";
    key: string;
    start_date?: Date;
    end_date?: Date;
    labels?: string[];
    client_id?: string;
    warehouse_id?: string;
    deliverer_id?: string;
  };
  data: {
    // pie chart these mfs
    count: {
      fulfilled_orders: number; // number of fulfilled orders (the ones with sent warehouse payments);
      draft_orders: number;
      pending_orders: number;
      problem_orders: number;
      in_progress_orders: number;
      awaiting_transfer_orders: number;
      awaiting_pickup_orders: number;
      cancelled_orders: number;
      refused_orders: number;
      deleted_orders: number; // ?
      active_orders: number; // number of orders (pending, awating transfer, problem, in progress)
      fulfilled_pickups: number;
      completion_rate_orders: number; // fulfilled orders count / (cancelled + fulfilled + draft)
    };
    time: {
      pending_orders: number;
      problem_orders: number;
      in_progress_orders: number;
      awaiting_transfer_orders: number;
      requested_to_end_orders: number; // draft/pending to end (draft, cancelled, fulfilled)
    };
    capital: {
      net: number; // paid cycles from warehouse total - cycle paid to client total (- admin payment)
      transfers_in: number; // total of transfer fee paid
      warehousing_in: number; // total of warehousing fee paid
      refused_in: number; // total of refused fee paid
      client_invoices_in: number; // without referral and packaging
      client_invoices_out: number; // without referral and packaging
      warehouse_invoices_in: number; // without referral and packaging
      warehouse_invoices_out: number; // without referral and packaging
      admin_payments_cash_in: number; //
      admin_payments_cash_out: number; //
      admin_payments_bank_in: number; //
      admin_payments_bank_out: number; //
      referral_out: number; //
      packaging_in: number; //
      orders_in: number; //
      orders_out: number; //
      pickups_in: number; //
      pickups_out: number; //
    };
    previous_counts?: {
      start_date: Date;
      end_date: Date;
      label?: string;
      fulfilled_orders: number;
      active_orders: number;
      cancelled_orders: number;
      deleted_orders: number;
      refused_orders: number;
      completion_rate_orders: number;
    }[];
    previous_capitals?: { start_date: Date; end_date: Date; label?: string; net: number }[];
    previous_times?: { start_date: Date; end_date: Date; label?: string; requested_to_end_orders: number }[];
    warehouse_counts?: {
      start_date?: Date;
      end_date?: Date;
      label?: string;
      warehouse: { _id: string; city: string };
      completion_rate_orders: number;
    }[];
    warehouse_times?: {
      start_date?: Date;
      end_date?: Date;
      label?: string;
      warehouse: { _id: string; city: string };
      pending_orders: number;
      requested_to_end_orders: number;
      awaiting_transfer_orders: number;
    }[];
    deliverer_counts?: {
      deliverer: { _id: string; name: string; warehouse: { _id: string; city: string } };
      start_date?: Date;
      end_date?: Date;
      label?: string;
      completion_rate_orders: number;
    }[];
    client_counts?: {
      client: { _id: string; brand: { name: string } };
      start_date?: Date;
      end_date?: Date;
      label?: string;
      completion_rate_orders: number;
    }[];
  };
  timestamps: { created: Date; expires_at?: Date };
}

export interface WarehouseStatistics {
  metadata: {
    role: "warehouse";
    warehouse_id: string;
    key: string;
    start_date?: Date;
    end_date?: Date;
    labels?: string[];
    deliverer_id?: string;
  };
  data: {
    count: {
      fulfilled_orders: number; // number of fulfilled orders (the ones with sent warehouse payments);
      pending_orders: number;
      problem_orders: number;
      in_progress_orders: number;
      awaiting_transfer_orders: number;
      cancelled_orders: number;
      refused_orders: number;
      active_orders: number; // number of orders (pending, awating transfer, problem, in progress)
      completion_rate_orders: number; // fulfilled orders count / (cancelled + fulfilled + draft)
    };
    time: {
      pending_orders: number;
      problem_orders: number;
      in_progress_orders: number;
      awaiting_transfer_orders: number;
      requested_to_end_orders: number;
    };
    capital: {
      net: number;
    };
    deliverer_counts?: {
      deliverer: { _id: string; name: string; warehouse: { _id: string; city: string } };
      start_date?: Date;
      end_date?: Date;
      label?: string;
      completion_rate_orders: number;
    }[];
  };
  timestamps: { created: Date; expires_at?: Date };
}

export interface DelivererStatistics {
  metadata: {
    role: "deliverer";
    deliverer_id: string;
    key: string;
    start_date?: Date;
    end_date?: Date;
    labels?: string[];
  };
  data: {
    count: {
      fulfilled_orders: number;
      pending_orders: number;
      problem_orders: number;
      in_progress_orders: number;
      cancelled_orders: number;
      refused_orders: number;
      active_orders: number;
      completion_rate_orders: number;
    };
    time: {
      in_progress_orders: number;
      started_to_end_orders: number;
    };
    capital: {
      net: number;
    };
  };
  timestamps: { created: Date; expires_at?: Date };
}
