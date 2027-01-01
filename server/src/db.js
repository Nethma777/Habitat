import pg from 'pg';

// Dates stay as 'YYYY-MM-DD' text. Turned into a moment in time, they could slip to the day before.
pg.types.setTypeParser(pg.types.builtins.DATE, (text) => text);

export const createPool = (connectionString) => new pg.Pool({ connectionString, max: 10 });

// Runs several changes as one: either all of them happen or none do.
export async function transaction(pool, work) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await work(client);
    await client.query('COMMIT');
    return result;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}
