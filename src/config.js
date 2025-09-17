const parseNumber = (value, defaultValue) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : defaultValue;
};

export const config = {
  port: parseNumber(process.env.PORT, 8080),
  supabase: {
    url: process.env.SUPABASE_URL || '',
    serviceRoleKey: process.env.SUPABASE_SERVICE_ROLE_KEY || '',
    table: process.env.SUPABASE_TABLE || 'product_snapshots'
  },
  langfuse: {
    host: process.env.LANGFUSE_HOST || 'https://cloud.langfuse.com',
    publicKey: process.env.LANGFUSE_PUBLIC_KEY || '',
    secretKey: process.env.LANGFUSE_SECRET_KEY || ''
  },
  mockData: {
    enabled: process.env.MOCK_DATA_ENABLED !== 'false'
  }
};

export const platformConfig = {
  jd: {
    name: '京东',
    apiUrl: process.env.JD_API_URL || '',
    affiliateUrl: process.env.JD_AFFILIATE_URL || ''
  },
  tmall: {
    name: '天猫',
    apiUrl: process.env.TMALL_API_URL || '',
    affiliateUrl: process.env.TMALL_AFFILIATE_URL || ''
  },
  xiaohongshu: {
    name: '小红书',
    apiUrl: process.env.XHS_API_URL || '',
    affiliateUrl: process.env.XHS_AFFILIATE_URL || ''
  }
};
