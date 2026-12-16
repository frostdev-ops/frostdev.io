import type { APIRoute, GetStaticPaths } from 'astro';
import { getSeriesBundle, releaseSeries } from '../../../../lib/kilnReleaseNotes';

export const getStaticPaths: GetStaticPaths = () =>
  releaseSeries.map((s) => ({ params: { series: s.id } }));

export const GET: APIRoute = ({ params }) => {
  const bundle = params.series ? getSeriesBundle(params.series) : undefined;
  if (!bundle) {
    return new Response(JSON.stringify({ error: 'Series not found' }), {
      status: 404,
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
    });
  }
  return new Response(JSON.stringify(bundle), {
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
};
