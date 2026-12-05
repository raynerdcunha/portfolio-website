const USERNAME = 'raynerdcunha';

const QUERY = `
  query userStats($username: String!) {
    matchedUser(username: $username) {
      submitStatsGlobal {
        acSubmissionNum { difficulty count }
      }
    }
  }`;

module.exports = async function handler(req, res) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ error: 'Method not allowed' });
  }
  try {
    if (Object.keys(req.query || {}).length) return res.status(400).json({ error: 'Invalid query' });
    const r = await fetch('https://leetcode.com/graphql', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Referer': 'https://leetcode.com/u/' + USERNAME + '/',
        'User-Agent': 'Mozilla/5.0 (compatible; portfolio-stats)'
      },
      body: JSON.stringify({ query: QUERY, variables: { username: USERNAME } }),
      signal: AbortSignal.timeout(8000)
    });
    if (!r.ok) throw new Error('LeetCode responded ' + r.status);

    const json = await r.json();
    const user = json && json.data && json.data.matchedUser;
    const rows = user && user.submitStatsGlobal && user.submitStatsGlobal.acSubmissionNum;
    if (!Array.isArray(rows)) throw new Error('Unexpected response shape');

    const pick = (d) => (rows.find((x) => x.difficulty === d) || {}).count;
    const out = { solved: pick('All'), easy: pick('Easy'), medium: pick('Medium'), hard: pick('Hard') };
    if (![out.solved, out.easy, out.medium, out.hard].every(Number.isFinite)) throw new Error('Missing counts');

    res.setHeader('Cache-Control', 'public, s-maxage=180, stale-while-revalidate=600');
    res.status(200).json(out);
  } catch (e) {
    res.setHeader('Cache-Control', 'public, s-maxage=30');
    res.status(502).json({ error: 'LeetCode stats unavailable' });
  }
};