export function getSeoDescription(dict, pageDescKey, fallbackText) {
  let desc = (pageDescKey ? dict[pageDescKey] : null) || fallbackText;
  
  if (desc.length < 110 && dict.hero_subtitle) {
    desc = `${desc} ${dict.hero_subtitle}`.trim();
  }
  
  if (desc.length > 160) {
    desc = desc.substring(0, 157) + '...';
  }
  
  return desc;
}
