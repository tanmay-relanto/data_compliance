const { DataSource } = require('typeorm');

const dataSource = new DataSource({
  type: 'postgres',
  url: 'postgresql://postgres.djkqhojfkjdjvbobqqaw:Tinykeenu123@aws-1-ap-northeast-1.pooler.supabase.com:5432/postgres',
  ssl: { rejectUnauthorized: false },
});

async function run() {
  await dataSource.initialize();
  await dataSource.query(`UPDATE accounts SET health_score = 15 WHERE name = 'Stratos Cloud'`);
  console.log('Stratos Cloud health score set to 15.');
  await dataSource.destroy();
}

run().catch(console.error);
