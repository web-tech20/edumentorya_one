const fs = require('fs');
const path = require('path');
const { createClient } = require('@supabase/supabase-js');

// Load environment variables if .env exists
require('dotenv').config({ path: path.join(__dirname, '../.env') });

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  console.error("❌ Erreur : SUPABASE_SERVICE_ROLE_KEY est requise dans votre fichier .env pour effectuer la synchronisation.");
  console.error("👉 Récupérez votre clé secrète 'service_role' dans Supabase Dashboard > Project Settings > API.");
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey, {
  auth: { persistSession: false, autoRefreshToken: false },
  global: {
    headers: {
      Authorization: `Bearer ${supabaseServiceKey}`
    }
  }
});

const docsDir = path.join(__dirname, '../Documentation-numerote-20261222T105006Z-1-001/Documentation-numerote');

async function syncArchives() {
  if (!fs.existsSync(docsDir)) {
    console.error("Directory not found:", docsDir);
    return;
  }

  const files = fs.readdirSync(docsDir).filter(f => f.toLowerCase().endsWith('.pdf'));
  console.log(`Found ${files.length} PDF exam files to sync...`);

  // Ensure storage bucket 'archives' exists
  const { data: buckets } = await supabase.storage.listBuckets();
  const bucketExists = buckets?.some(b => b.name === 'archives');
  if (!bucketExists) {
    const { error: bucketErr } = await supabase.storage.createBucket('archives', { public: true });
    if (bucketErr) {
      console.error("Could not create storage bucket 'archives':", bucketErr.message);
    } else {
      console.log("Created 'archives' storage bucket successfully.");
    }
  }

  for (const file of files) {
    const filePath = path.join(docsDir, file);
    const fileBuffer = fs.readFileSync(filePath);

    const safeFileName = file
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-zA-Z0-9.-]/g, '_');
    const storagePath = `exams/${safeFileName}`;

    console.log(`Uploading ${file} to Supabase Storage...`);
    const { error: uploadErr } = await supabase.storage
      .from('archives')
      .upload(storagePath, fileBuffer, { upsert: true, contentType: 'application/pdf' });

    if (uploadErr) {
      console.error(`Error uploading ${file}:`, uploadErr.message);
      continue;
    }

    const { data: { publicUrl } } = supabase.storage
      .from('archives')
      .getPublicUrl(storagePath);

    // Parse university & metadata from filename
    let university = "UAC";
    if (file.includes("FADESP")) university = "UAC / FADESP";
    else if (file.includes("FASEG")) university = "UAC / FASEG";

    let year = "2023-2024";
    const yearMatch = file.match(/20\d{2}[-–]20\d{2}|20\d{2}/);
    if (yearMatch) year = yearMatch[0];

    const title = file.replace(/\.pdf$/i, '').replace(/_/g, ' ');
    const codeMatch = file.match(/(L[123]|M[12]|CACG|ECO|DROIT|MAT|PHY)\w*/i);
    const code = codeMatch ? codeMatch[0] : "EXAM";

    console.log(`Inserting metadata for ${title}...`);
    const { data: existing } = await supabase
      .from('archives')
      .select('id')
      .eq('title', title)
      .maybeSingle();

    let dbErr = null;
    if (existing) {
      const { error } = await supabase
        .from('archives')
        .update({
          university,
          year,
          exam_type: "Examen Officiel",
          code,
          price: "Gratuit",
          duration: "3h00",
          summary: `Épreuve officielle issue du fonds documentaire officiel de l'UAC. Fichier source : ${file}`,
          sample_question: `Consultez le document PDF complet pour voir l'énoncé détaillé de l'épreuve de ${title}.`,
          file_url: publicUrl
        })
        .eq('id', existing.id);
      dbErr = error;
    } else {
      const { error } = await supabase
        .from('archives')
        .insert({
          title,
          university,
          year,
          exam_type: "Examen Officiel",
          code,
          price: "Gratuit",
          duration: "3h00",
          summary: `Épreuve officielle issue du fonds documentaire officiel de l'UAC. Fichier source : ${file}`,
          sample_question: `Consultez le document PDF complet pour voir l'énoncé détaillé de l'épreuve de ${title}.`,
          file_url: publicUrl
        });
      dbErr = error;
    }

    if (dbErr) {
      console.error(`Error inserting DB record for ${file}:`, dbErr.message);
    } else {
      console.log(`Successfully synced: ${file}`);
    }
  }

  console.log("Archives synchronization completed successfully!");
}

syncArchives();
