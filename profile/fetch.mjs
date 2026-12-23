import {readFile,writeFile,mkdir} from 'node:fs/promises';
const dir=new URL('.',import.meta.url);
const {username}=JSON.parse(await readFile(new URL('config.json',dir)));
const token=process.env.GITHUB_TOKEN;
if(!token){console.log('No GITHUB_TOKEN: skipping fetch, render will use existing or sample data.');process.exit(0)}
async function gql(query,variables){
 const r=await fetch('https://api.github.com/graphql',{method:'POST',headers:{authorization:`bearer ${token}`,'user-agent':'profile-cards'},body:JSON.stringify({query,variables})});
 const j=await r.json(); if(!r.ok||j.errors)throw new Error(JSON.stringify(j.errors??j)); return j.data;
}
const {user:u}=await gql(`query($l:String!){user(login:$l){followers{totalCount} pullRequests{totalCount} issues{totalCount}
 contributionsCollection{totalCommitContributions contributionCalendar{totalContributions weeks{contributionDays{date contributionCount contributionLevel}}}}}}`,{l:username});
let repos=[],after=null;
do{const {user}=await gql(`query($l:String!,$a:String){user(login:$l){repositories(first:100,after:$a,ownerAffiliations:OWNER,isFork:false,privacy:PUBLIC){pageInfo{hasNextPage endCursor} nodes{name url description pushedAt primaryLanguage{name} repositoryTopics(first:3){nodes{topic{name}}} stargazerCount languages(first:20){edges{size node{name}}}}}}}`,{l:username,a:after});
 repos.push(...user.repositories.nodes);after=user.repositories.pageInfo.hasNextPage?user.repositories.pageInfo.endCursor:null}while(after);
const langs={};let stars=0;
for(const r of repos){stars+=r.stargazerCount;for(const e of r.languages.edges)langs[e.node.name]=(langs[e.node.name]||0)+e.size}
const L=['NONE','FIRST_QUARTILE','SECOND_QUARTILE','THIRD_QUARTILE','FOURTH_QUARTILE'];
const c=u.contributionsCollection;
await mkdir(new URL('data/',dir),{recursive:true});
await writeFile(new URL('data/github.json',dir),JSON.stringify({commits:c.totalCommitContributions,prs:u.pullRequests.totalCount,issues:u.issues.totalCount,stars,repos:repos.length,followers:u.followers.totalCount,
 recent:repos.filter(r=>r.name.toLowerCase()!==username.toLowerCase()).sort((a,b)=>b.pushedAt.localeCompare(a.pushedAt)).slice(0,4).map(r=>({name:r.name,url:r.url,desc:r.description||'',date:r.pushedAt.slice(0,10),lang:r.primaryLanguage?.name||'',tags:r.repositoryTopics.nodes.map(n=>n.topic.name)})),total:c.contributionCalendar.totalContributions,
 days:c.contributionCalendar.weeks.flatMap(w=>w.contributionDays).map(d=>({date:d.date,count:d.contributionCount,level:L.indexOf(d.contributionLevel)})),langs},null,1));
console.log('Saved profile/data/github.json');
