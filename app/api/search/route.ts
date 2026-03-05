import { NextResponse } from 'next/server';
import { supabase } from '../../lib/supabaseClient';
import { HfInference } from '@huggingface/inference';

const hf = new HfInference(process.env.HUGGINGFACE_API_KEY);

export async function POST(req: Request) {
  try {
    const { query } = await req.json();
    const enrichedQuery = `Produk ${query}`;

    const output = await hf.featureExtraction({
      model: 'sentence-transformers/all-MiniLM-L6-v2',
      inputs: enrichedQuery, 
    });
    
    const embeddingArray = output as number[];

    const { data: products, error } = await supabase.rpc('match_products', {
      query_embedding: embeddingArray,
      match_threshold: 0.26, 
      match_count: 5
    });

    if (error) throw error;

    return NextResponse.json({ 
      query: query,
      embedding: embeddingArray, 
      results: products 
    });

  } catch (error) {
    console.error("Search API Error:", error);
    return NextResponse.json({ error: "Gagal melakukan pencarian" }, { status: 500 });
  }
}