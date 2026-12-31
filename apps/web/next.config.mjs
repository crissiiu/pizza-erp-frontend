const responseHeaders = [
  {key:'X-Content-Type-Options',value:'nosniff'},
  {key:'X-Frame-Options',value:'DENY'},
  {key:'Referrer-Policy',value:'no-referrer'},
  {key:'Permissions-Policy',value:'camera=(), microphone=(), geolocation=()'},
  {key:'Content-Security-Policy',value:"frame-ancestors 'none'; base-uri 'self'; object-src 'none'"},
];
export default {
  reactStrictMode:true,
  poweredByHeader:false,
  async headers(){return [{source:'/:path*',headers:responseHeaders}];},
};
