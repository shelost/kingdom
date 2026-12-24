"""Chorus tunes for /songs. One bar per string; each token is syllable/pitch/length in quarter beats.
-/1 is a rest, ~/D4/1 carries the last syllable to a new pitch, =/1 holds the same pitch across a barline.
Every tune and lyric here is our own. Pitches are as sung (middle C = C4)."""
import re

STEP = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}
BAR = {'4/4': 4, '3/4': 3, '12/8': 6}
INTRO = 2                                                       # bars before the tune comes in


def midi(name):
    m = re.match(r'^([A-G])([#b]?)(\d)$', name)
    return STEP[m[1]] + {'#': 1, 'b': -1, '': 0}[m[2]] + 12 * (int(m[3]) + 1)


def T(id, ko, en, ts, bpm, key, kq, style, lead, bars, chords, tr=0, who=None):
    """key: sharps (+) or flats (-). chords: 'Am' or 'Am:2 G:2' per bar. who: {bar number: singer id}."""
    out = []
    for b in bars:
        row = []
        for tok in b.split():
            p = tok.split('/')
            if p[0] == '-':
                row.append(('-', None, None, float(p[1])))
            elif p[0] == '=':
                row.append(('=', None, None, float(p[1])))
            else:
                row.append((p[0], p[1], midi(p[1]) + tr, float(p[2])))
        out.append(row)
    ch = []
    for c in chords:
        parts = [x.split(':') for x in c.split()]
        ch.append([(p[0], float(p[1]) if len(p) > 1 else BAR[ts]) for p in parts])
    return dict(id=id, ko=ko, en=en, ts=ts, bpm=bpm, key=key, kq=kq, style=style, lead=lead, bars=out, ch=ch, tr=tr, who=who or {})


MUNHEE = dict(id='munhee', text='한땀꿰매고두땀풀어요내일도이옷이뜯어지게다고친날엔안오실까봐매듭은아직못지었어요', options=[
    T('a', '바늘', 'The needle', '3/4', 104, -1, 'F major', 'waltz', {'munhee': 'gayageum'}, [
        '한/C4/1 땀/D4/.5 꿰/F4/.5 매/G4/1', '고/A4/2 -/1', '두/C5/1 땀/A4/.5 풀/G4/.5 어/F4/1', '요/G4/2 -/1',
        '내/C4/1 일/D4/.5 도/F4/.5 이/G4/1', '옷/A4/1 이/G4/.5 뜯/F4/.5 어/D4/1', '지/F4/1 게/G4/2', '=/2 -/1',
        '다/A4/1 고/A4/.5 친/C5/.5 날/D5/1', '엔/C5/2 -/.5 안/A4/.5', '오/C5/1 실/A4/.5 까/G4/.5 봐/A4/1', '~/G4/2 -/1',
        '매/F4/1 듭/G4/.5 은/A4/.5 아/C5/1', '직/A4/2 -/1', '못/G4/1 지/F4/.5 었/D4/.5 어/F4/1', '요/G4/3'],
      ['F', 'Dm', 'Am7', 'C', 'F', 'Dm', 'Gm7', 'C7', 'Bbmaj7', 'F', 'Am7', 'C7', 'Dm7', 'F', 'Gm7', 'C7']),
    T('b', '물레', 'The spinning wheel', '12/8', 108, -1, 'D minor', 'gutgeori', {'munhee': 'daegeum'}, [
        '한/A4/1 땀/C5/.5 꿰/D5/1.5 매/C5/1 고/A4/.5 -/1.5', '두/A4/1 땀/G4/.5 풀/F4/1 어/G4/.5 요/D4/1.5 -/1.5',
        '내/D4/1 일/F4/.5 도/G4/1.5 이/A4/1 옷/C5/.5 이/A4/1.5', '뜯/G4/1 어/A4/.5 지/G4/1 게/G4/2.5 -/1',
        '다/C5/1 고/D5/.5 친/F5/1.5 날/D5/1 엔/C5/.5 -/1.5', '안/D5/1 오/C5/.5 실/A4/1 까/G4/.5 봐/A4/1.5 -/1.5',
        '매/A4/1 듭/C5/.5 은/A4/1 아/G4/.5 직/F4/1.5 -/.5 못/D4/1', '지/G4/1 었/F4/.5 어/C4/1.5 요/D4/3'],
      ['Dm7', 'F:3 Dm:3', 'Dm:1.5 C:1.5 F:3', 'C', 'F:1.5 Bb:4.5', 'Dm:3 Am:3', 'F:3 Bb:3', 'C:3 Dm:3']),
    T('c', '고백', 'The slow confession', '4/4', 74, 2, 'D major', 'ballad', {'munhee': 'gayageum'}, [
        '-/.5 한/F#4/.5 땀/F#4/.5 꿰/E4/.5 매/F#4/.5 고/A4/1.5', '-/.5 두/A4/.5 땀/A4/.5 풀/G4/.5 어/F#4/.5 요/E4/1.5',
        '-/.5 내/D4/.5 일/F#4/.5 도/A4/.5 이/B4/1 옷/A4/.5 이/F#4/.5', '뜯/G4/.5 어/A4/.5 지/F#4/1 게/E4/1.5 -/.5',
        '다/F#4/.5 고/G4/.5 친/A4/.5 날/D5/1.5 엔/C#5/.5 -/.5', '안/B4/.5 오/C#5/.5 실/D5/.5 까/B4/.5 봐/A4/1.5 -/.5',
        '-/.5 매/B4/.5 듭/A4/.5 은/F#4/.5 아/G4/1 직/F#4/.5 -/.5', '못/E4/.5 지/E4/.5 었/F#4/.5 어/G4/.5 요/F#4/2'],
      ['D', 'A', 'Bm7', 'G:2 A:2', 'Gmaj7', 'D/F#', 'Em7', 'A7:2 D:2']),
])

CHUNCHU = dict(id='chunchu', text='눈한번감지않았다네이름을삼키고웃는낯으로절을하마누구에게든절을하마백제를삼킬때까지', options=[
    T('a', '대답 없는 물음', 'The question left hanging', '4/4', 92, 0, 'A minor', 'pulse', {'chunchu': 'haegeum'}, [
        '-/.5 눈/A3/.5 한/C4/.25 번/A3/.25 감/E4/1 지/D4/.5 않/C4/.5 았/D4/.5', '다/E4/1.5 -/1 네/A3/.5 이/C4/.5 름/D4/.5',
        '을/E4/1 삼/G4/1 키/E4/.5 고/D4/1 -/.5', '-/.5 웃/A3/.5 는/C4/.25 낯/A3/.25 으/E4/.5 로/D4/.5 절/C4/.5 을/D4/.5 하/E4/.5',
        '마/E4/1 -/.5 누/E4/.5 구/G4/.5 에/E4/.5 게/G4/.5 든/E4/.5', '절/A4/1.5 을/G4/.5 하/E4/.5 마/D4/1 -/.5',
        '-/.5 백/C4/.5 제/D4/.5 를/E4/1 삼/G4/.5 킬/E4/1', '때/D4/.5 까/C4/.5 지/E4/3'],
      ['Am', 'Am', 'C:2 G:2', 'Am', 'Em', 'F:2 G:2', 'C', 'E7']),
    T('b', '셈', 'The tally', '4/4', 88, -1, 'D minor', 'patter', {'chunchu': 'gayageum'}, [
        '눈/D4/.5 한/D4/.25 번/D4/.25 감/D4/.5 지/C4/.25 않/D4/.25 았/F4/.5 다/D4/1 -/.5',
        '-/.5 네/D4/.25 이/D4/.25 름/F4/.5 을/C4/.25 삼/D4/.75 키/C4/.5 고/A3/.5 -/.5',
        '웃/D4/.25 는/D4/.25 낯/D4/.5 으/C4/.25 로/D4/.25 절/G4/.75 을/F4/.25 하/D4/.5 마/D4/.5 -/.5',
        '누/D4/.25 구/D4/.25 에/D4/.25 게/D4/.25 든/F4/.5 절/A4/1 을/G4/.5 하/F4/.5 마/E4/.5',
        '-/.5 백/A3/.5 제/D4/.5 를/F4/1.5 삼/E4/.5 킬/F4/.5', '때/G4/1 까/F4/.5 지/D4/2 -/.5',
        '-/.5 백/D4/.5 제/F4/.5 를/A4/1.5 삼/G4/.5 킬/A4/.5', '때/Bb4/1 까/A4/.5 지/D4/2.5'],
      ['Dm', 'Bb', 'Gm', 'Dm:1.5 A7:2.5', 'Bb', 'Gm:1.5 Dm:2.5', 'F', 'Gm:1.5 Dm:2.5']),
    T('c', '절', 'The bow', '12/8', 84, -3, 'C minor', 'slow68', {'chunchu': 'cello'}, [
        '눈/G4/1.5 한/F4/1 번/Eb4/.5 감/F4/1 지/Eb4/.5 않/D4/1 았/C4/.5', '다/D4/2.5 -/.5 네/G3/1 이/Ab3/.5 름/Bb3/1 을/C4/.5',
        '삼/Eb4/2 키/D4/1 고/C4/1.5 -/1.5', '웃/C4/1 는/D4/.5 낯/Eb4/1 으/F4/.5 로/G4/1.5 -/1.5',
        '절/Ab4/1.5 을/G4/1 하/F4/.5 마/D4/2 -/1', '누/Eb4/1 구/F4/.5 에/G4/1 게/Ab4/.5 든/Bb4/1.5 절/Ab4/1 을/G4/.5',
        '하/F4/.5 마/G4/1.5 -/1 백/G4/1 제/Ab4/.5 를/G4/1.5', '삼/F4/1 킬/Eb4/.5 때/D4/1 까/B3/.5 지/C4/3'],
      ['Cm', 'G:3 Eb:3', 'Ab', 'Cm:3 Eb:3', 'Fm:3 Bb:3', 'Eb', 'Cm', 'G7:3 Cm:3']),
])

GYEBEK = dict(id='gyebek', text='하나둘셋세어봐도내것은하나도없다이름도임금이주셨고목숨도맡긴지오래다나에게남은것은말한마디나는약조했다', options=[
    T('a', '내려 세기', 'Counting down', '4/4', 74, -1, 'D minor', 'ballad', {'gyebek': 'cello'}, [
        '하/A3/1 나/A3/.5 둘/G3/1 셋/F3/1 -/.5', '세/A3/.5 어/A3/.5 봐/G3/1 도/F3/1.5 -/.5',
        '-/.5 내/D3/.5 것/F3/.5 은/G3/.5 하/A3/1 나/C4/.5 도/A3/.5', '없/G3/1.5 다/A3/2 -/.5',
        '이/D4/1 름/D4/.5 도/C4/.5 임/Bb3/.5 금/A3/.5 이/G3/1', '주/A3/.5 셨/Bb3/.5 고/C4/2 -/1',
        '목/C4/1 숨/C4/.5 도/Bb3/.5 맡/A3/.5 긴/G3/.5 지/F3/1', '오/Bb3/.5 래/G3/.5 다/A3/2 -/1',
        '나/D4/1.5 에/C4/.5 게/A3/1 남/C4/.5 은/D4/.5', '것/D4/.5 은/C4/.5 말/F4/1.5 한/E4/.5 마/D4/.5 디/C4/.5',
        '-/1 나/A3/1 는/A3/1 -/1', '약/A3/1 조/F3/.5 했/E3/.5 다/D3/2'],
      ['Dm', 'Bb', 'F', 'A7', 'Gm', 'C', 'F', 'A7', 'Dm', 'Bb', 'A7', 'Dm']),
    T('b', '한 칸씩 위로', 'One step higher', '4/4', 78, -1, 'D minor to D major', 'rise', {'gyebek': 'cello'}, [
        '-/.5 하/D3/.5 나/D3/.5 둘/E3/.5 셋/F3/1 세/E3/.5 어/D3/.5', '봐/F3/1 도/D3/2 -/1',
        '-/.5 내/E3/.5 것/E3/.5 은/F3/.5 하/G3/1 나/F3/.5 도/E3/.5', '없/F3/1 다/E3/2 -/1',
        '-/.5 이/F3/.5 름/F3/.5 도/G3/.5 임/A3/1 금/G3/.5 이/F3/.5', '주/G3/.5 셨/A3/.5 고/Bb3/2 -/1',
        '-/.5 목/G3/.5 숨/G3/.5 도/A3/.5 맡/Bb3/1 긴/A3/.5 지/G3/.5', '오/A3/.5 래/B3/.5 다/C#4/2 -/1',
        '나/D4/1.5 에/D4/.5 게/C#4/.5 남/B3/.5 은/A3/1', '것/G3/.5 은/A3/.5 말/B3/1.5 한/A3/.5 마/G3/.5 디/F#3/.5',
        '-/1 나/B3/1 는/A3/1 -/1', '약/F#4/1 조/E4/.5 했/E4/.5 다/D4/2'],
      ['Dm', 'Bb', 'C', 'Am', 'F', 'Gm', 'Gm', 'A7', 'D', 'G', 'Em7:2 A7:2', 'D:1 A7:1 D:2']),
    T('c', '북', 'The drum', '12/8', 114, 0, 'A minor', 'march68', {'gyebek': 'nabal'}, [
        '하/A3/1 나/A3/.5 둘/A3/1.5 셋/C4/1.5 -/1.5', '세/A3/1 어/A3/.5 봐/C4/1 도/D4/.5 내/E4/1 것/D4/.5 은/C4/1.5',
        '하/D4/1 나/C4/.5 도/A3/1 없/G3/.5 다/A3/2 -/1', '이/E4/1 름/E4/.5 도/D4/1 임/C4/.5 금/D4/1 이/C4/.5 주/A3/1 셨/C4/.5',
        '고/D4/2 -/1 목/E4/1 숨/E4/.5 도/D4/1 맡/C4/.5', '긴/D4/1 지/C4/.5 오/A3/1 래/G3/.5 다/A3/2 -/1',
        '나/E4/1 에/G4/.5 게/E4/1 남/D4/.5 은/E4/1 것/D4/.5 은/C4/1 말/D4/.5', '한/E4/1 마/D4/.5 디/E4/3 -/1.5',
        '나/A3/1.5 는/A3/1.5 약/A4/3', '조/G4/1 ~/E4/.5 했/D4/1 ~/C4/.5 다/A3/3'],
      ['Am', 'Am', 'G:1.5 Am:4.5', 'Am:3 G:1.5 Am:1.5', 'G:3 C:1.5 G:1.5', 'G:1.5 Am:4.5', 'C:3 Am:3', 'Em', 'Am:3 F:3', 'G:3 Am:3']),
])

SUNDUK = dict(id='sunduk', text='폐하라는이름은벗어두고덕만이라불러다오마당에서셈을놓친그날부터부르고싶던이름입니다평생에한번이면된다덕만아유신아', options=[
    T('a', '한 곡조', 'One hymn', '4/4', 66, 1, 'E minor', 'hymn', {'sunduk': 'daegeum', 'yushin': 'cello'}, [
        '폐/E4/1 하/E4/1 라/A4/.5 는/A4/.5 이/B4/1', '름/B4/1 은/A4/.5 벗/B4/.5 어/A4/.5 두/G4/.5 고/E4/1',
        '-/1 덕/E4/.5 만/G4/.5 이/A4/1 라/B4/1', '불/D5/1 러/B4/.5 다/A4/.5 오/B4/1.5 -/.5',
        '마/G3/.5 당/G3/.5 에/C4/.5 서/C4/.5 셈/D4/1 을/C4/.5 놓/D4/.5', '친/C4/.5 그/D4/.5 날/E4/1 부/D4/.5 터/G3/1 -/.5',
        '부/G3/.5 르/B3/.5 고/D4/1 싶/E4/.5 던/D4/.5 이/G4/1', '름/E4/.5 입/D4/.5 니/C4/1 다/D4/1.5 -/.5',
        '평/E4/1 생/E4/.5 에/A4/.5 한/B4/1 번/A4/.5 이/B4/.5', '면/D5/1 된/B4/.5 다/A4/2 -/.5',
        '-/1 덕/G3/1 만/C4/.5 아/D4/1.5', '유/B4/1 신/A4/1 아/E4/2'],
      ['Em:2 Am:2', 'G:2 Em:2', 'C:2 Am:1 Em:1', 'G:2 Em:2', 'C:2 G:2', 'Am:2 G:2', 'G:2 C:2', 'Am:2 D:2', 'Am:2 Em:2', 'G:1.5 D:2.5', 'C:2 G:2', 'Am:2 Em:2'],
      who={1: 'sunduk', 5: 'yushin', 9: 'sunduk', 11: 'yushin', 12: 'sunduk'}),
    T('b', '자장가', 'Lullaby', '3/4', 84, -1, 'F major', 'lullaby', {'sunduk': 'daegeum', 'yushin': 'cello'}, [
        '폐/C5/1 하/A4/.5 라/A4/.5 는/C5/1', '이/D5/1 름/C5/.5 은/A4/.5 벗/G4/1', '어/A4/1 두/G4/.5 고/F4/1.5', '-/1.5 덕/F4/.5 만/G4/.5 이/A4/.5',
        '라/Bb4/1 불/A4/1 러/G4/1', '다/F4/1 오/G4/2', '마/C4/1 당/A3/.5 에/A3/.5 서/C4/1', '셈/D4/1 을/C4/.5 놓/A3/.5 친/G3/1',
        '그/A3/1 날/C4/1 부/D4/1', '터/C4/2 -/1', '부/C4/1 르/D4/.5 고/E4/.5 싶/F4/1', '던/E4/1 이/D4/1 름/C4/1',
        '입/Bb3/1 니/A3/.5 다/G3/1.5', '평/D5/1 생/C5/.5 에/Bb4/.5 한/A4/1', '번/Bb4/1 이/A4/.5 면/G4/.5 된/A4/1', '다/C5/2 -/1',
        '덕/D4/1 만/C4/.5 아/A3/1.5', '유/A4/1 신/G4/.5 아/F4/1.5'],
      ['F', 'Bb:2 C:1', 'F', 'Dm', 'Gm', 'C', 'F', 'Bb:2 Gm:1', 'F', 'C7', 'F', 'Am', 'Gm', 'Bb:2 F:1', 'Gm:2 F:1', 'F', 'Dm', 'C7:1.5 F:1.5'],
      who={1: 'sunduk', 7: 'yushin', 14: 'sunduk', 17: 'yushin', 18: 'sunduk'}),
    T('c', '꺼지지 않는 등불', 'The lamp stays lit', '4/4', 68, -3, 'E flat major', 'ballad', {'sunduk': 'gayageum', 'yushin': 'cello'}, [
        '-/.5 폐/Bb4/.5 하/Bb4/.5 라/Ab4/.5 는/G4/1 이/Ab4/.5 름/Bb4/.5', '은/C5/1.5 벗/Bb4/.5 어/G4/.5 두/F4/.5 고/F4/1',
        '-/.5 덕/Eb4/.5 만/Eb4/.5 이/F4/.5 라/G4/1 불/Ab4/.5 러/G4/.5', '다/F4/.5 오/Bb4/2.5 -/1',
        '-/.5 마/Bb3/.5 당/Bb3/.5 에/Ab3/.5 서/G3/.5 셈/Ab3/.5 을/Bb3/.5 놓/C4/.5', '친/Eb4/1 그/D4/.5 날/C4/1 부/Bb3/.5 터/C4/1',
        '-/.5 부/C4/.5 르/D4/.5 고/Eb4/.5 싶/F4/1 던/Eb4/.5 이/G4/.5', '름/F4/1 입/Eb4/.5 니/D4/.5 다/Bb3/1.5 -/.5',
        '평/C5/1 생/Bb4/.5 에/Ab4/.5 한/G4/.5 번/Ab4/.5 이/Bb4/1', '면/Eb5/1.5 된/D5/.5 다/C5/1.5 -/.5',
        '-/.5 덕/Eb4/1 만/F4/.5 아/G4/2', '유/Bb4/1 신/Ab4/.5 아/G4/2.5'],
      ['Eb', 'Cm:2 Bb:2', 'Abmaj7', 'Bb', 'Eb', 'Cm', 'Fm7', 'Bb', 'Ab:2 Eb:2', 'Cm', 'Abmaj7:2 Eb/Bb:2', 'Bb7:1.5 Eb:2.5'],
      who={1: 'sunduk', 5: 'yushin', 9: 'sunduk', 11: 'yushin', 12: 'sunduk'}),
])

HAEMOSU = dict(id='haemosu', text='오늘은해가늦는다해라내가여기있으니까저녁에늦으셨어요두번은물어보셔야죠그럼다시그럼다시하루쯤밤이없어도돼', options=[
    T('a', '해의 걸음', 'The strut', '4/4', 104, 4, 'E major', 'funk', {'haemosu': 'sax', 'yuhwa': 'daegeum'}, [
        '오/E3/.5 늘/G#3/.5 은/B3/.5 -/.5 해/E4/1 가/C#4/.5 늦/B3/.5', '는/C#4/.5 다/B3/.5 해/G#3/.5 라/B3/1 -/1.5',
        '내/E3/.5 가/G#3/.5 여/B3/.5 기/C#4/1 있/E4/.5 으/C#4/.5 니/B3/.5', '까/B3/1.5 -/2.5',
        '-/.5 저/B4/.5 녁/B4/.5 에/C#5/.5 늦/E5/1 으/C#5/.5 셨/B4/.5', '어/C#5/.5 요/G#4/1.5 -/2',
        '-/.5 두/G#4/.5 번/A4/.5 은/B4/.5 물/C#5/1 어/B4/.5 보/A4/.5', '셔/G#4/.5 야/F#4/.5 죠/F#4/1.5 -/1.5',
        '-/1 그/B3/.5 럼/B3/.5 다/E4/.5 시/E4/1 -/.5', '-/1 그/C#4/.5 럼/C#4/.5 다/G#4/.5 시/E4/1 -/.5',
        '하/F#4/.5 루/E4/.5 쯤/C#4/.5 밤/E4/1 이/C#4/.5 없/B3/.5 어/C#4/.5', '도/B3/1 -/.5 돼/B3/.5 ~/E4/2'],
      ['E', 'C#m7', 'A', 'B', 'A', 'E', 'F#m7', 'B', 'E', 'C#m7', 'A', 'B:1.5 E:2.5'],
      who={1: 'haemosu', 5: 'yuhwa', 9: 'haemosu'}),
    T('b', '긴 오후', 'The long afternoon', '12/8', 84, 2, 'B minor', 'slowjam', {'haemosu': 'sax', 'yuhwa': 'daegeum'}, [
        '오/B3/1 늘/D4/.5 은/E4/1 해/F#4/.5 가/E4/1.5 늦/D4/1 는/B3/.5', '다/C#4/1 해/B3/.5 라/A3/2.5 -/2',
        '내/B3/1 가/D4/.5 여/E4/1 기/F#4/.5 있/A4/1.5 으/F#4/1 니/E4/.5', '까/F#4/2 -/1 저/B4/1 녁/B4/.5 에/A4/1 늦/B4/.5',
        '으/D5/1.5 셨/C#5/1 어/B4/.5 요/A4/2 -/1', '두/F#4/1 번/A4/.5 은/B4/1.5 물/C#5/1 어/B4/.5 보/A4/1 셔/F#4/.5',
        '야/G4/1 죠/F#4/2 그/B3/1 럼/D4/.5 다/F#4/1 시/E4/.5', '-/1.5 그/D4/1 럼/F#4/.5 다/A4/1.5 시/F#4/1.5',
        '하/E4/1 루/F#4/.5 쯤/E4/1 밤/D4/.5 이/E4/1 없/D4/.5 어/B3/1 도/A3/.5', '돼/B3/4.5 -/1.5'],
      ['Bm7:3 Em7:3', 'A', 'Gmaj7:3 F#m7:3', 'Bm7:3 Gmaj7:3', 'Em7:3 A:3', 'Bm7:3 F#m7:3', 'Em7:3 Bm7:3', 'Gmaj7:3 D:3', 'Em7:3 A7:3', 'Bm7'],
      who={1: 'haemosu', 4: 'yuhwa', 7: 'haemosu'}),
    T('c', '잔치', 'The feast', '4/4', 124, 3, 'A major', 'disco', {'haemosu': 'trumpet', 'yuhwa': 'gayageum'}, [
        '오/E4/.5 늘/E4/.5 은/F#4/.5 해/E4/1 가/C#4/.5 -/.5 늦/B3/.5', '는/C#4/.5 다/E4/1 해/C#4/.5 라/B3/1.5 -/.5',
        '내/C#4/.5 가/C#4/.5 여/B3/.5 기/A3/1 있/B3/.5 으/C#4/.5 니/E4/.5', '까/F#4/2 -/2',
        '저/A4/.5 녁/B4/.5 에/C#5/1 늦/B4/.5 으/A4/.5 셨/F#4/.5 어/A4/.5', '요/B4/2 -/2',
        '두/C#5/.5 번/C#5/.5 은/B4/.5 물/A4/1 어/B4/.5 보/C#5/.5 셔/E5/.5', '야/C#5/.5 죠/B4/1.5 -/2',
        '그/A3/.5 럼/A3/.5 다/E4/.5 시/E4/1 -/1.5', '그/B3/.5 럼/B3/.5 다/F#4/.5 시/F#4/1 -/1.5',
        '하/C#4/.5 루/E4/.5 쯤/F#4/.5 밤/A4/1 이/F#4/.5 없/E4/.5 어/C#4/.5', '도/B3/.5 돼/A3/3 -/.5'],
      ['A', 'E', 'F#m', 'D', 'A:2 D:2', 'E', 'F#m', 'E', 'A', 'Bm', 'D:2 E:2', 'A'],
      who={1: 'haemosu', 5: 'yuhwa', 9: 'haemosu'}),
])

KANGRIM = dict(id='kangrim', text='한번부르면돌아보고두번부르면신을신고세번부르면따라나서지임금이든거지든이름은누구나한줄이야', options=[
    T('a', '검은 도포', 'The black coat', '4/4', 96, 1, 'E minor', 'strut', {'kangrim': 'nabal'}, [
        '한/E3/1 번/E3/.5 부/G3/.5 르/Bb3/1 면/B3/1', '-/.5 돌/D4/.5 아/B3/.5 보/Bb3/.5 고/G3/1.5 -/.5',
        '두/E3/1 번/E3/.5 부/G3/.5 르/Bb3/1 면/B3/1', '-/.5 신/E4/.5 을/D4/.5 신/B3/.5 고/A3/1.5 -/.5',
        '세/E3/1 번/G3/.5 부/Bb3/.5 르/B3/1 면/E4/1', '-/.5 따/G4/.5 라/E4/.5 나/D4/.5 서/B3/.5 지/A3/1.5',
        '임/G3/.5 금/G3/.5 이/A3/.5 든/B3/1 거/D4/.5 지/B3/.5 든/G3/.5', '-/.5 이/A3/.5 름/A3/.5 은/B3/.5 누/C4/1 구/B3/.5 나/A3/.5',
        '한/B3/1 -/1 줄/Bb3/1 -/1', '이/G3/.5 야/E3/2 -/1.5'],
      ['Em', 'Em', 'Em', 'A7', 'Em', 'C7:2 B7:2', 'G', 'Am', 'Em', 'Em'], who={1: 'kangrim'}),
    T('b', '저승 왈츠', 'The underworld waltz', '3/4', 164, -2, 'G minor', 'macabre', {'kangrim': 'bassoon'}, [
        '한/D4/2 번/D4/1', '부/Eb4/1 르/D4/1 면/C4/1', '돌/D4/1 아/Bb3/1 보/A3/1', '고/G3/2 -/1',
        '두/D4/2 번/D4/1', '부/F4/1 르/Eb4/1 면/D4/1', '신/Eb4/1 을/D4/1 신/C4/1', '고/D4/2 -/1',
        '세/G4/2 번/G4/1', '부/Ab4/1 르/G4/1 면/F4/1', '따/Eb4/1 라/F4/1 나/G4/1', '서/F#4/1 지/D4/2',
        '임/D4/1 금/C4/1 이/Bb3/1', '든/A3/1 거/Bb3/1 지/C4/1', '든/D4/2 -/1', '이/D4/1 름/Eb4/1 은/F4/1',
        '누/Eb4/1 구/D4/1 나/C4/1', '한/D4/1 줄/C4/1 이/A3/1', '야/G3/3', '=/2 -/1'],
      ['Gm', 'Cm', 'Gm', 'Gm', 'Gm', 'Bb', 'Cm', 'D', 'Gm', 'Fm', 'Cm', 'D7', 'Gm', 'F', 'Bb', 'Bb', 'Cm', 'D7', 'Gm', 'Gm'], who={1: 'kangrim'}),
    T('c', '상엿소리', 'The bier song', '12/8', 96, 0, 'A minor', 'dirge', {'kangrim': 'haegeum', 'crowd': 'nabal'}, [
        '한/A3/1 번/A3/.5 부/C4/1 르/D4/.5 면/E4/3', '돌/E4/1 아/D4/.5 보/C4/1 고/A3/.5 어/E3/1 허/A3/2',
        '두/A3/1 번/A3/.5 부/C4/1 르/D4/.5 면/E4/3', '신/G4/1 을/E4/.5 신/D4/1 고/E4/.5 어/E3/1 허/A3/2',
        '세/E4/1 번/E4/.5 부/G4/1 르/E4/.5 면/D4/3', '따/E4/1 라/D4/.5 나/C4/1 서/D4/.5 지/A3/3',
        '임/C4/1 금/C4/.5 이/D4/1 든/C4/.5 거/A3/1 지/G3/.5 든/A3/1.5', '이/E4/1 름/D4/.5 은/C4/1 누/D4/.5 구/E4/1 나/C4/.5 -/1.5',
        '한/D4/1.5 줄/C4/1 이/G3/.5 야/A3/3', '어/E3/1 허/A3/2 어/C4/1 허/A3/2'],
      ['Am', 'Am', 'Am:3 C:3', 'G:3 Am:3', 'C:3 G:3', 'Am', 'F:3 Am:3', 'Am:3 C:3', 'Dm:1.5 G:1.5 Am:3', 'Am'], who={1: 'kangrim'}),
])

# Yushin's four came first and were arranged on their own (their sketches are finished files, so
# sketch.py leaves them alone); they are here so the engraver and the checker treat all songs alike.
YUSHIN = dict(id='yushin', text='공주님저를보내주십시오제발이말을듣지않습니다가라그한마디면천리라도가겠습니다', options=[
    T('a', '꽃잎', 'Falling petals', '4/4', 68, 1, 'E minor', 'elsewhere', {'yushin': 'gayageum'}, [
        '공/A4/1 주/G4/.5 님/E4/1.5 -/.5 저/D4/.5', '를/E4/.5 보/G4/.5 내/E4/.5 주/D4/.5 십/B3/.5 시/A3/.5 오/B3/1',
        '-/.5 제/B3/.5 발/D4/.5 이/E4/1 말/G4/.5 을/E4/.5 듣/D4/.5', '지/E4/.5 않/D4/.5 습/B3/.5 니/A3/.5 다/B3/2',
        '가/E4/.5 라/G4/2 -/.5 그/E4/.5 한/D4/.5', '마/E4/.5 디/D4/.5 면/B3/2 -/1',
        '천/A3/.5 리/B3/.5 라/D4/.5 도/E4/1 가/D4/.5 겠/B3/.5 습/A3/.5', '니/G3/1 다/E3/3'],
      ['Am7', 'Em7', 'C', 'Bm7', 'C', 'G', 'Am7:2 Bm7:2', 'Em']),
    T('b', '세 번의 노크', 'Three knocks', '4/4', 72, 1, 'G major', 'elsewhere', {'yushin': 'daegeum'}, [
        '-/.5 공/D4/.5 주/D4/.5 님/D4/1 -/.5 저/D4/.5 를/D4/.5', '보/G4/1 내/F#4/.5 주/E4/.5 십/D4/.5 시/B3/.5 오/D4/1',
        '-/.5 제/D4/.5 발/D4/.5 이/D4/1 -/.5 말/D4/.5 을/D4/.5', '듣/A4/1 지/G4/.5 않/F#4/.5 습/E4/.5 니/F#4/.5 다/D4/1',
        '-/.5 가/G4/.5 라/B4/1.5 -/.5 그/A4/.5 한/G4/.5', '마/F#4/.5 디/G4/.5 면/E4/2 -/1',
        '-/.5 천/E4/.5 리/E4/.5 라/E4/.5 도/G4/1 가/F#4/.5 겠/E4/.5', '습/D4/.5 니/E4/.5 다/D4/3'],
      ['G', 'D/F#', 'Em7', 'Bm7', 'Cmaj7', 'Am7', 'Am7:2 D7:2', 'G']),
    T('c', '뛰어오르기', 'The leap', '4/4', 76, -3, 'C minor', 'elsewhere', {'yushin': 'cello'}, [
        '-/1 공/C3/.5 주/D3/.5 님/Eb3/.5 -/.5 저/F3/.5 를/G3/.5', '보/Eb4/2 내/C4/1 주/Bb3/.5 십/Ab3/.5',
        '시/Bb3/.5 오/G3/1 -/.5 제/F3/.5 발/G3/.5 이/Bb3/1', '말/F4/1.5 을/Eb4/.5 듣/D4/.5 지/Eb4/.5 않/D4/.5 습/Bb3/.5',
        '니/Bb3/.5 다/C4/1 -/.5 가/Eb4/.5 라/G4/1.5', '-/.5 그/G4/.5 한/Ab4/.5 마/G4/.5 디/F4/.5 면/Eb4/1.5',
        '천/F4/.5 리/G4/.5 라/F4/.5 도/Eb4/1 가/D4/.5 겠/Eb4/.5 습/D4/.5', '니/Bb3/.5 다/C4/3.5'],
      ['Cm', 'Ab', 'Eb', 'Bb', 'Cm', 'Ab', 'Fm7:2 Bb:2', 'Cm']),
    T('d', '달밤의 물결', 'Moonlit ripple', '12/8', 87, 2, 'D major', 'elsewhere', {'yushin': 'gayageum'}, [
        '공/A3/1 주/B3/.5 님/D4/1.5 저/E4/1 를/D4/.5 보/F#4/1.5', '내/E4/1 주/D4/.5 십/B3/1 시/D4/.5 오/A3/2.5 -/.5',
        '제/A3/1 발/B3/.5 이/D4/1.5 말/E4/1 을/F#4/.5 듣/A4/1.5', '지/F#4/1 않/E4/.5 습/D4/1 니/E4/.5 다/E4/2.5 -/.5',
        '가/F#4/1 라/A4/2 그/F#4/1 한/E4/.5 마/F#4/1.5', '디/E4/1 면/F#4/3.5 -/1.5',
        '천/A4/1 리/B4/.5 라/A4/1 도/F#4/.5 가/E4/1.5 겠/D4/1 습/E4/.5', '니/B3/1 다/D4/3.5 -/1.5'],
      ['D', 'Bm7', 'Gmaj7', 'A', 'Bm7', 'F#m7', 'G:3 A:3', 'D']),
])


NEW = [MUNHEE, CHUNCHU, GYEBEK, SUNDUK, HAEMOSU, KANGRIM]
SONGS = [YUSHIN] + NEW

NAMES = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}


def chord(sym):
    r, q, _, bs = re.match(r'^([A-G][b#]?)(maj7|m7|m|7)?(/([A-G][b#]?))?$', sym).group(1, 2, 3, 4)
    pc = lambda n: (NAMES[n[0]] + (1 if '#' in n else -1 if 'b' in n[1:] else 0)) % 12
    iv = {None: (0, 4, 7), 'm': (0, 3, 7), 'm7': (0, 3, 7, 10), 'maj7': (0, 4, 7, 11), '7': (0, 4, 7, 10)}[q]
    return pc(r), [(pc(r) + i) % 12 for i in iv], pc(bs) if bs else pc(r)


def events(o):
    """[syllable or None (carried), start beat, length, midi, pitch name, bar index]; holds are merged."""
    L = BAR[o['ts']]
    out = []
    for i, b in enumerate(o['bars']):
        t = i * L
        for s, name, m, l in b:
            if s == '=':
                out[-1][2] += l
            elif s != '-':
                out.append([None if s == '~' else s, t, l, m, name, i])
            t += l
    return out


def singer_at(o, bar):
    """Who is singing in this bar (index from 0)."""
    who = None
    for n, w in sorted(o['who'].items()):
        if n - 1 <= bar:
            who = w
    return who


if __name__ == '__main__':
    for s in SONGS:
        for o in s['options']:
            L = BAR[o['ts']]
            tag = f"{s['id']}-{o['id']}"
            assert len(o['bars']) == len(o['ch']), (tag, len(o['bars']), len(o['ch']))
            for i, b in enumerate(o['bars']):
                assert abs(sum(n[3] for n in b) - L) < 1e-9, (tag, i + 1, sum(n[3] for n in b))
                assert sum(c[1] for c in o['ch'][i]) == L, (tag, i + 1, 'chords')
            ev = events(o)
            sung = ''.join(e[0] or '' for e in ev)
            note = '' if sung == s['text'] else ('repeats/answers: ' + sung if sung.replace('어허', '').startswith(s['text']) or s['text'] in sung.replace('어허', '') else 'LYRIC DIFFERS ' + sung)
            clash = []
            for e in ev:
                c = 0
                for sy, cl in o['ch'][e[5]]:
                    if c <= e[1] - e[5] * L < c + cl and e[2] >= 1 and e[3] % 12 not in chord(sy)[1]:
                        clash.append((e[5] + 1, e[0], e[4], sy))
                    c += cl
            ps = [e[3] for e in ev]
            print(tag, len(sung), 'range', min(ps), max(ps), 'bars', len(o['bars']), f"{len(o['bars'])*L*60/o['bpm']:.0f}s", note, 'off-chord', clash)
