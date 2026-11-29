import {describe,expect,it} from "vitest";
import nextConfig,{SHORT_LINKS} from "../../next.config.mjs";
import {readFileSync} from "node:fs";

describe("endereços curtos de origem",()=>{
  it("cada endereço curto leva à app com uma origem que o funil aceita",async()=>{
    const redirects=await nextConfig.redirects();
    const accepted=readFileSync("db/migrations/013_funnel_source_weekly.sql","utf8");
    expect(redirects.find(row=>row.source==="/tiktok")).toMatchObject({destination:"/?utm_source=tiktok",permanent:false});
    for(const source of Object.values(SHORT_LINKS))expect(accepted).toContain(`'${source}'`);
  });
});
