export const COLUMN_COMMENT_PATHS=Object.freeze([
 '/columns/bird-on-power-line.html',
 '/columns/electricity-from-power-plant.html',
 '/columns/japan-50hz-60hz-history.html',
 '/columns/phone-charger-ac-dc.html',
 '/columns/power-outage-at-home.html',
 '/columns/watt-and-kwh.html',
]);
export const COLUMN_COMMENT_RELEASE='a61efd345050979a3753a914ded217147719fad492b5274e88a9a7860113d268';
export const columnCommentReleaseGroups=Object.freeze([Object.freeze({paths:COLUMN_COMMENT_PATHS,release:COLUMN_COMMENT_RELEASE})]);
export const ALL_COLUMN_COMMENT_PATHS=COLUMN_COMMENT_PATHS;
export const isColumnCommentPath=path=>ALL_COLUMN_COMMENT_PATHS.includes(path);
export const isColumnCommentRelease=(path,release)=>isColumnCommentPath(path)&&release===COLUMN_COMMENT_RELEASE;
