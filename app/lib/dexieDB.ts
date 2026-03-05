import Dexie, { Table } from 'dexie';

// Mendefinisikan bentuk data yang akan disimpan di memori browser
export interface SearchCache {
  id?: number;
  query: string;          // Teks yang dicari user (misal: "sepatu lari")
  embedding: number[];    // Vektor angka (384 dimensi) dari teks tersebut
  results: any[];         // Data produk hasil pencariannya
  createdAt: number;      // Waktu pencarian (buat ngapus cache yang udah usang nanti)
}

export class VectorCacheDB extends Dexie {
  searchCache!: Table<SearchCache>;

  constructor() {
    super('VectorCacheDB');
    // Kita menentukan kolom mana saja yang dijadikan index (yang bisa dicari dengan cepat)
    this.version(1).stores({
      searchCache: '++id, query, createdAt' 
    });
  }
}

// Inisialisasi database lokalnya
export const db = new VectorCacheDB();