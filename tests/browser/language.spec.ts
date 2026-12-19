import {test,expect,type Page} from '@playwright/test';

const key='pg:runes-and-ruines:locale';
const command=(page:Page,id:string)=>page.locator(`[data-command="${id}"]`).first();
const globe=(page:Page)=>page.locator('#language-button');
const option=(page:Page,lang:string)=>page.locator(`[data-locale="${lang}"]`);
const snapshot=(page:Page)=>page.evaluate(()=>JSON.parse((window as any).render_game_to_text()));
async function switchTo(page:Page,lang:string){
 await globe(page).click();
 await option(page,lang).click();
 await expect(page.locator('html')).toHaveAttribute('lang',lang);
}
test.use({locale:'ru-RU',hasTouch:true});
test('English first, keyboard and in-place dialogue, journal and saved preference',async({page})=>{
 await page.goto('/');
 await expect(command(page,'start')).toContainText('Enter Asterna');
 await expect(page.locator('.version')).toHaveText(/^v[0-9]+[.][0-9]+[.][0-9]+$/);
 await globe(page).press('Enter');
 await expect(option(page,'en')).toHaveAttribute('aria-pressed','true');
 await page.keyboard.press('ArrowDown');
 await page.keyboard.press('Space');
 await expect(command(page,'start')).toContainText('Войти');
 await page.reload();
 await command(page,'start').click();
 await expect(page.locator('.intro-layout')).toContainText('Искрик');
 await switchTo(page,'en');
 await expect(page.locator('.intro-layout')).toContainText('Sparky');
 await command(page,'begin').click();
 await page.keyboard.press('w');
 await page.keyboard.press('j');
 const before=await snapshot(page);
 await switchTo(page,'ru');
 await expect(page.locator('.panel')).toContainText('ЖУРНАЛ ЖОРЖА');
 await switchTo(page,'en');
 expect(await snapshot(page)).toEqual(before);
 await page.keyboard.press('Escape');
 await switchTo(page,'ru');
 await page.keyboard.press('Tab');
 expect((await snapshot(page)).mode).toBe('inventory');
 await page.reload();
 await command(page,'start').click();
 await command(page,'new').click();
 await expect(page.locator('.intro-layout')).toContainText('Искрик');
});
test('bad locale or blocked storage keeps English fallback and session switching',async({page})=>{
 await page.addInitScript(k=>localStorage.setItem(k,'xx'),key);
 await page.goto('/');
 await expect(command(page,'start')).toContainText('Enter Asterna');
 await page.addInitScript(()=>Object.defineProperty(window,'localStorage',{get(){throw new Error('denied')}}));
 await page.reload();
 await expect(command(page,'start')).toContainText('Enter Asterna');
 await switchTo(page,'ru');
 await command(page,'start').click();
 await expect(page.locator('.intro-layout')).toContainText('Искрик');
});
test('landscape globe and pause via touch',async({page})=>{
 await page.setViewportSize({width:640,height:360});
 await page.goto('/');
 for(const lang of ['ru','en']){
  const size=await globe(page).boundingBox();
  expect(Math.min(size!.width,size!.height)).toBeGreaterThanOrEqual(44);
  await globe(page).tap();
  await option(page,lang).tap();
  expect((await snapshot(page)).locale).toBe(lang);
  if(lang==='ru'){
   await command(page,'start').tap();
   await command(page,'begin').tap();
   await command(page,'panel:pause').tap();
  }
 }
 expect((await snapshot(page)).mode).toBe('pause');
 expect((await snapshot(page)).turns).toBe(0);
});
