const test = require('node:test');
const assert = require('node:assert/strict');
const {discoverHoststormSettings, trustedConfiguration} = require('../app/internal_packages/onboarding/lib/hoststorm-discovery');
const config = domain => ({version:1,provider:'hoststorm',domain,imap:{host:'mail.hoststorm.com.br',port:993,security:'tls'},smtp:{host:'mail.hoststorm.com.br',port:587,security:'starttls'}});
test('HOSTSTORM MX yields TLS settings and full email login without sending mail',async()=>{
 const result = await discoverHoststormSettings('contato@hoststorm.net',{resolveMx:async()=>[{exchange:'MAIL.HOSTSTORM.COM.BR.'}],readConfiguration:()=>{throw Error('No HTTP needed')}});
 assert.equal(result.smtp_port,587);assert.equal(result.imap_port,993);assert.equal(result.imap_username,'contato@hoststorm.net');
 assert.equal(result.smtp_verification,'login');assert.equal(result.imap_allow_insecure_ssl,false);
 assert.equal(result.smtp_allow_insecure_ssl,false);assert.ok(!('password' in result));
 assert.equal(result.container_folder,'HOSTSTORM');
});
test('central discovery sends domain only and accepts no attacker server',async()=>{
 const result=await discoverHoststormSettings('private-person@customer.test',{resolveMx:async()=>[],readConfiguration:async domain=>{assert.equal(domain,'customer.test');return config(domain)}});
 assert.equal(result.smtp_username,'private-person@customer.test');
 const bad=config('customer.test');bad.imap.host='attacker.example';assert.equal(trustedConfiguration(bad,'customer.test'),false);
 assert.equal(trustedConfiguration(config('other.test'),'customer.test'),false);
});
test('DNS and HTTP failures preserve normal/manual provider setup',async()=>{
 assert.equal(await discoverHoststormSettings('a@example.com',{resolveMx:async()=>{throw Error('offline')},readConfiguration:async()=>{throw Error('offline')}}),null);
 assert.equal(await discoverHoststormSettings('a@gmail.com',{resolveMx:async()=>[{exchange:'gmail-smtp-in.l.google.com'}],readConfiguration:async()=>null}),null);
});
test('bad email never causes discovery traffic',async()=>{
 for(const email of ['a@b@c.com','a@localhost','a b@example.com','',null])assert.equal(await discoverHoststormSettings(email,{resolveMx:()=>{throw Error('should not resolve')}}),null);
});

test('names resembling HOSTSTORM do not change another mail provider',async()=>{
 const options={resolveMx:async()=>[{exchange:'mail.hoststorm.com.br.attacker.test'}],readConfiguration:async()=>null};
 assert.equal(await discoverHoststormSettings('person@external.test',options),null);
 const value=config('external.test');value.smtp.security='none';assert.equal(trustedConfiguration(value,'external.test'),false);
});
