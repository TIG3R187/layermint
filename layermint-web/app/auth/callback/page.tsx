import AuthCallbackClient from './AuthCallbackClient';

type SearchParams = Promise<{
  code?: string;
  next?: string;
  token_hash?: string;
  type?: string;
}>;

export default async function AuthCallbackPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;

  return (
    <div className="section-wrap pb-16 pt-8">
      <AuthCallbackClient code={params.code} next={params.next} tokenHash={params.token_hash} type={params.type} />
    </div>
  );
}
