import { supabase } from '../../../config/supabase';

export const VehicleLogModel = {
    getAll: async (companyId: string, filters?: any) => {
        // Supabase returns at most 1000 rows per request; read page by page so
        // the newest trips are not cut off once there are more than that.
        const PAGE = 1000;
        const rows: any[] = [];
        for (let from = 0; ; from += PAGE) {
            let query = supabase
                .from('keil_vehicle_logs')
                .select(`
                    *,
                    vehicle:keil_vehicles!keil_vehicle_logs_vehicle_id_fkey(registration_number, vehicle_type),
                    supervisor:users!keil_vehicle_logs_supervisor_id_fkey(name),
                    route:keil_routes!keil_vehicle_logs_route_id_fkey(
                        route_name,
                        route_code
                    )
                `)
                .eq('company_id', companyId)
                .order('created_at', { ascending: true }) // the order they were added: first added first
                .order('id') // a fixed order, so pages neither repeat nor skip rows
                .range(from, from + PAGE - 1);

            if (filters?.vehicle_id && filters.vehicle_id !== 'all') { // 'all' = the page's "All vehicles" choice
                query = query.eq('vehicle_id', filters.vehicle_id);
            }
            if (filters?.from_date) {
                query = query.gte('log_date', filters.from_date);
            }
            if (filters?.to_date) {
                query = query.lte('log_date', filters.to_date);
            }

            const { data, error } = await query;
            if (error) throw error;
            rows.push(...(data || []));
            if (!data || data.length < PAGE) break;
        }
        return rows;
    },

    create: async (payload: any) => {
        const { data, error } = await supabase
            .from('keil_vehicle_logs')
            .insert([payload])
            .select()
            .single();
        if (error) throw error;
        return data;
    },

    update: async (id: string, payload: any) => {
        const { data, error } = await supabase
            .from('keil_vehicle_logs')
            .update(payload)
            .eq('id', id)
            .select()
            .single();
        if (error) throw error;
        return data;
    },

    delete: async (id: string) => {
        const { error } = await supabase
            .from('keil_vehicle_logs')
            .delete()
            .eq('id', id);
        if (error) throw error;
        return true;
    }
};
