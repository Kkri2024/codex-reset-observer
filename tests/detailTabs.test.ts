import { describe, expect, it } from 'vitest';
import { detailTabFromHash, nextDetailTab } from '../src/detailTabs';
describe('detail navigation',()=>{
  it('maps direct and legacy anchors to the right panel',()=>{
    expect(detailTabFromHash('')).toBe('tibo');
    expect(detailTabFromHash('#tibo')).toBe('tibo');
    expect(detailTabFromHash('#history')).toBe('history');
    expect(detailTabFromHash('#timeline-proof')).toBe('history');
    expect(detailTabFromHash('#sources')).toBe('sources');
    expect(detailTabFromHash('#forecast')).toBe('sources');
  });
  it('cycles with arrows and supports Home and End',()=>{
    expect(nextDetailTab('tibo','ArrowLeft')).toBe('sources');
    expect(nextDetailTab('sources','ArrowRight')).toBe('tibo');
    expect(nextDetailTab('tibo','ArrowRight')).toBe('history');
    expect(nextDetailTab('history','Home')).toBe('tibo');
    expect(nextDetailTab('history','End')).toBe('sources');
    expect(nextDetailTab('history','Tab')).toBeNull();
  });
});
