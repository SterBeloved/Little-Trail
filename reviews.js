/* Optional, user-reported post-hike feedback. Missing historical fields stay unknown. */
(function(root){
 const choices={waterReview:{label:'飲水',options:{'':'未記錄',short:'不夠',enough:'剛好',leftover:'剩得較多'}},foodReview:{label:'路餐',options:{'':'未記錄',short:'不夠',enough:'剛好',leftover:'剩得較多'}},gearReview:{label:'裝備體驗',options:{'':'未記錄',good:'好用',mixed:'部分需調整',problem:'有問題'}},routeReview:{label:'路線難度感受',options:{'':'未記錄',easy:'偏輕鬆',suitable:'適合自己',hard:'太吃力'}}};
 function clean(record){const out={};for(const [key,field] of Object.entries(choices)){const value=record[key]??'';if(typeof value!=='string'||!Object.hasOwn(field.options,value))throw Error('Invalid feedback: '+key);out[key]=value}const next=record.nextTime??'';if(typeof next!=='string'||next.length>300)throw Error('Invalid next-hike note');out.nextTime=next;return out}
 function summary(record){const lines=[];for(const [key,field] of Object.entries(choices))if(record[key]&&Object.hasOwn(field.options,record[key]))lines.push(field.label+'：'+field.options[record[key]]);if(record.nextTime?.trim())lines.push('下次調整：'+record.nextTime.trim());return lines.join('；')}
 root.TrailReviews={choices,clean,summary};
})(typeof window==='undefined'?globalThis:window);
