export async function generateRule(instruction: string, domain: string) {
  const url = process.env.NEXT_PUBLIC_GENERATE_RULE_URL || '/api/generate-rule'
  const res = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ instruction, domain }) })
  return res.json()
}
