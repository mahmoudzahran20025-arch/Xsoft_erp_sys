import { getSQLExecutor } from '../db/sql/executor';

export interface Supplier {
    id: string;
    name: string;
    contact_person?: string;
    phone?: string;
    email?: string;
    tax_id?: string;
    address?: string;
    active: boolean;
    created_at: number; // timestamp
    updated_at: number; // timestamp
}

export class SuppliersRepository {
    private static instance: SuppliersRepository;

    private constructor() { }

    public static getInstance(): SuppliersRepository {
        if (!SuppliersRepository.instance) {
            SuppliersRepository.instance = new SuppliersRepository();
        }
        return SuppliersRepository.instance;
    }

    /**
     * List suppliers
     */
    async findAll(activeOnly: boolean = true): Promise<Supplier[]> {
        const sql = getSQLExecutor();
        let query = 'SELECT * FROM suppliers';
        const params: any[] = [];

        if (activeOnly) {
            query += ' WHERE active = 1';
        }

        query += ' ORDER BY name ASC';

        const { rows } = await sql.query(query, params);
        return rows as unknown as Supplier[];
    }

    /**
     * Get supplier by ID
     */
    async getById(id: string): Promise<Supplier | null> {
        const sql = getSQLExecutor();
        const { rows } = await sql.query('SELECT * FROM suppliers WHERE id = ?', [id]);
        return rows.length > 0 ? rows[0] as unknown as Supplier : null;
    }

    /**
     * Create supplier
     */
    async create(data: Omit<Supplier, 'id' | 'created_at' | 'updated_at'>): Promise<Supplier> {
        const sql = getSQLExecutor();
        const id = crypto.randomUUID();
        const now = Date.now();

        await sql.query(`
            INSERT INTO suppliers (
                id, name, contact_person, phone, email, tax_id, address, active, created_at, updated_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `, [
            id,
            data.name,
            data.contact_person || null,
            data.phone || null,
            data.email || null,
            data.tax_id || null,
            data.address || null,
            data.active ? 1 : 0,
            now,
            now
        ]);

        return this.getById(id) as Promise<Supplier>;
    }

    /**
     * Update supplier
     */
    async update(id: string, data: Partial<Supplier>): Promise<boolean> {
        const sql = getSQLExecutor();
        const updates: string[] = [];
        const params: any[] = [];

        if (data.name !== undefined) { updates.push('name = ?'); params.push(data.name); }
        if (data.contact_person !== undefined) { updates.push('contact_person = ?'); params.push(data.contact_person); }
        if (data.phone !== undefined) { updates.push('phone = ?'); params.push(data.phone); }
        if (data.email !== undefined) { updates.push('email = ?'); params.push(data.email); }
        if (data.tax_id !== undefined) { updates.push('tax_id = ?'); params.push(data.tax_id); }
        if (data.address !== undefined) { updates.push('address = ?'); params.push(data.address); }
        if (data.active !== undefined) { updates.push('active = ?'); params.push(data.active ? 1 : 0); }

        if (updates.length === 0) return false;

        updates.push('updated_at = ?');
        params.push(Date.now());
        params.push(id);

        await sql.query(`UPDATE suppliers SET ${updates.join(', ')} WHERE id = ?`, params);
        return true;
    }
}

export const getSuppliersRepository = () => SuppliersRepository.getInstance();
