import {attachProductionArticleComments} from './article-production-mount.mjs';
import {columnCommentReleaseGroups} from './column-scope.mjs';
const path=location.pathname;
const group=columnCommentReleaseGroups.find(g=>g.paths.includes(path) || g.paths.includes(path+'.html'));
if(group)void attachProductionArticleComments({enabled:true,allowedPaths:new Set(group.paths),releaseSha:group.release});
