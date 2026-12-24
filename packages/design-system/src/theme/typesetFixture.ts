export const typesetCopy = {
  title: 'Understanding API traffic',
  intro:
    'A traffic report connects individual requests to the behaviour of an application. Start with the endpoints that carry important data, then compare their activity over time.',
  detail:
    'Look for changes in request volume, response codes and latency. A single unusual request is useful context, but a repeated pattern is a stronger reason to investigate.',
  quote:
    'Keep the explanation close to the evidence so another person can follow the investigation.',
};

export const typesetEndpoints = [
  {
    path: '/api/v1/accounts',
    method: 'GET',
    requests: '12,480',
    latency: '128 ms',
    owner: 'Account services',
    status: 'Monitored',
  },
  {
    path: '/api/v1/transactions',
    method: 'POST',
    requests: '8,230',
    latency: '246 ms',
    owner: 'Payment services',
    status: 'Monitored',
  },
  {
    path: '/api/v1/notifications',
    method: 'GET',
    requests: '5,190',
    latency: '84 ms',
    owner: 'Notification services',
    status: 'Learning',
  },
];
