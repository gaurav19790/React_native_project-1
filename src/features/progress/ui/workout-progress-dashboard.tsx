import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Feather from '@expo/vector-icons/Feather';
import type { AppState } from '../../../data/default-profile';
import { useTheme } from '../../../shared/ui/theme';
import { summarizeTraining, trainingKey } from '../../workouts/training-log';
import { mondayFor, progressMonth, shiftProgressDate, workoutWeek } from '../workout-progress';
import type { HistoryAccess } from '../history-access';

const weekdays=['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
const dateLabel=(key:string)=>new Date(key+'T12:00:00').toLocaleDateString(undefined,{day:'numeric',month:'short',year:'numeric'});
const shortDate=(key:string)=>new Date(key+'T12:00:00').toLocaleDateString(undefined,{day:'numeric',month:'short'});
const compact=StyleSheet.create({
  card:{padding:14,gap:8},
  row:{flexDirection:'row',alignItems:'center',flexWrap:'nowrap',gap:6},
  control:{minWidth:44,minHeight:44,paddingHorizontal:8,paddingVertical:0,marginTop:0,alignItems:'center',justifyContent:'center'},
  metric:{flex:1,minHeight:44,paddingHorizontal:8,paddingVertical:0,alignItems:'center',justifyContent:'center'},
});
type Metric='sets'|'volume'|'minutes';
export default function WorkoutProgressDashboard({state,today,access,onUpgrade}:{state:AppState;today:string;access:HistoryAccess;onUpgrade:()=>void}) {
  const {ui,colors}=useTheme();
  const [chosen,setChosen]=useState<string|null>(null);
  const selected=access.clamp(chosen??today);
  const [metric,setMetric]=useState<Metric>('sets');
  const [calendar,setCalendar]=useState(false);
  const [details,setDetails]=useState(false);
  const [month,setMonth]=useState(()=>today.slice(0,7));
  const visibleMonth=month<access.start.slice(0,7)?access.start.slice(0,7):month>today.slice(0,7)?today.slice(0,7):month;
  const [year,monthNumber]=visibleMonth.split('-').map(Number);
  const days=useMemo(()=>workoutWeek(state.trainingLogs,state.workoutSessions,selected,today),[state.trainingLogs,state.workoutSessions,selected,today]);
  const current=days.find(day=>day.date===selected)!;
  const max=Math.max(1,...days.map(day=>day[metric]));
  const units=metric==='sets'?'working sets':metric==='volume'?'kg × reps':'session minutes';
  const weekTotal=days.reduce((sum,day)=>sum+day[metric],0);
  const loggedDates=useMemo(()=>new Set(state.trainingLogs.filter(log=>log.date<=today&&summarizeTraining(log).workingSets>0).map(log=>log.date)),[state.trainingLogs,today]);
  const moveMonth=(offset:number)=>{
    const d=new Date(year,monthNumber-1+offset,1,12);
    setMonth(`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`);
  };
  return <View style={[ui.card,compact.card]}>
    <View style={compact.row}>
      <View style={{flex:1}}><Text style={ui.eyebrow}>WORKOUT ACTIVITY</Text><Text style={[ui.title,{fontSize:21}]}>{Math.round(weekTotal*10)/10} {units}</Text></View>
      <Pressable accessibilityRole="button" accessibilityLabel="Choose progress date" accessibilityState={{expanded:calendar}}
        onPress={()=>{setMonth(selected.slice(0,7));setCalendar(v=>!v);}} style={[ui.secondary,compact.control]}><Feather name={calendar?'x':'calendar'} size={20} color={colors.ink}/></Pressable>
    </View>
    <View style={compact.row}>{(['sets','volume','minutes'] as const).map(value=><Pressable key={value} accessibilityRole="button"
      accessibilityState={{selected:metric===value}} onPress={()=>setMetric(value)} style={[ui.chip,compact.metric,metric===value&&ui.chipActive]}>
      <Text style={[ui.chipText,{fontSize:12},metric===value&&ui.chipTextActive]}>{value==='sets'?'Sets':value==='volume'?'Volume':'Minutes'}</Text>
    </Pressable>)}</View>
    {!calendar&&<>
    <View style={compact.row}>
      <Pressable accessibilityRole="button" accessibilityLabel="Previous workout week" disabled={mondayFor(selected)<=mondayFor(access.start)} onPress={()=>setChosen(access.clamp(shiftProgressDate(selected,-7)))} style={[ui.secondary,compact.control,{opacity:mondayFor(selected)<=mondayFor(access.start)?0.4:1}]}><Feather name="chevron-left" size={18} color={colors.ink}/></Pressable>
      <Text accessibilityLabel={`${dateLabel(days[0].date)} to ${dateLabel(days[6].date)}`} style={[ui.caption,{flex:1,textAlign:'center'}]}>{shortDate(days[0].date)} – {shortDate(days[6].date)}</Text>
      <Pressable accessibilityRole="button" accessibilityLabel="Next workout week" disabled={mondayFor(selected)>=mondayFor(today)}
        onPress={()=>setChosen(shiftProgressDate(selected,7)>today?today:shiftProgressDate(selected,7))} style={[ui.secondary,compact.control,{opacity:mondayFor(selected)>=mondayFor(today)?0.4:1}]}><Feather name="chevron-right" size={18} color={colors.ink}/></Pressable>
    </View>
    <View style={{flexDirection:'row',gap:4}}>{days.map((day,index)=><Pressable key={day.date} accessibilityRole="button"
      accessibilityLabel={access.contains(day.date)?`${weekdays[index]} ${day.date}: ${day[metric]} ${units}`:`${weekdays[index]} ${day.date}: outside available history`} accessibilityState={{selected:day.date===selected,disabled:!access.contains(day.date)}}
      disabled={!access.contains(day.date)} onPress={()=>{setChosen(day.date);setDetails(true);}} style={{flex:1,alignItems:'center',gap:3,opacity:access.contains(day.date)?1:0.4}}>
      <Text style={[ui.caption,{fontSize:11}]}>{weekdays[index]}</Text>
      <View style={{height:72,width:'100%',justifyContent:'flex-end',alignItems:'center',backgroundColor:colors.surface,borderRadius:6}}>
        <View style={{width:'56%',height:day[metric]/max*68,backgroundColor:day.date===selected?colors.green:colors.muted,borderRadius:4}}/>
      </View>
      <Text style={[ui.caption,{fontSize:11,color:day.date===selected?colors.green:colors.ink}]}>{access.contains(day.date)?Math.round(day[metric]*10)/10:'—'}</Text>
    </Pressable>)}</View>
    <Text style={[ui.caption,{fontSize:11,lineHeight:16}]}>{metric==='volume'?'Added weight × reps · excludes timed work':metric==='minutes'?'Completed session time · includes rests':'Working sets · excludes warm-ups'}</Text>
    </>}
    {calendar&&<View style={{gap:10}}>
      <View style={[compact.row,{justifyContent:'space-between'}]}>
        <Pressable accessibilityRole="button" accessibilityLabel="Previous progress month" disabled={visibleMonth<=access.start.slice(0,7)} onPress={()=>moveMonth(-1)} style={[ui.secondary,compact.control,{opacity:visibleMonth<=access.start.slice(0,7)?0.4:1}]}><Feather name="chevron-left" size={18} color={colors.ink}/></Pressable>
        <Text style={ui.label}>{new Date(year,monthNumber-1,1,12).toLocaleDateString(undefined,{month:'long',year:'numeric'})}</Text>
        <Pressable accessibilityRole="button" accessibilityLabel="Next progress month" disabled={visibleMonth>=today.slice(0,7)} onPress={()=>moveMonth(1)} style={[ui.secondary,compact.control,{opacity:visibleMonth>=today.slice(0,7)?0.4:1}]}><Feather name="chevron-right" size={18} color={colors.ink}/></Pressable>
      </View>
      <View style={{flexDirection:'row'}}>{weekdays.map(day=><Text key={day} style={[ui.caption,{width:'14.285%',textAlign:'center',fontSize:11}]}>{day.slice(0,1)}</Text>)}</View>
      <View style={{flexDirection:'row',flexWrap:'wrap'}}>{progressMonth(year,monthNumber-1).map((date,index)=>date?<Pressable key={date}
        accessibilityRole="button" accessibilityLabel={`${date}${access.contains(date)?loggedDates.has(date)?' · workout logged':'':' · outside available history'}`} accessibilityState={{selected:date===selected,disabled:!access.contains(date)}}
        disabled={!access.contains(date)} onPress={()=>{setChosen(date);setCalendar(false);setDetails(true);}} style={{width:'14.285%',minHeight:46,alignItems:'center',justifyContent:'center',borderRadius:10,backgroundColor:date===selected?colors.softGreen:undefined,opacity:access.contains(date)?1:0.35,gap:3}}>
        <Text style={[ui.body,{color:date===selected?colors.green:colors.ink}]}>{Number(date.slice(-2))}</Text>
        <View style={{width:4,height:4,borderRadius:2,backgroundColor:loggedDates.has(date)?colors.green:'transparent'}}/>
      </Pressable>:<View key={`blank-${index}`} style={{width:'14.285%',minHeight:46}}/>)}</View>
    </View>}
    <View style={{borderTopWidth:1,borderTopColor:colors.line,paddingTop:4,gap:4}}>
      <View style={compact.row}>
        <Pressable accessibilityRole="button" accessibilityLabel="Show workout details" accessibilityState={{expanded:details}} onPress={()=>setDetails(value=>!value)} style={[compact.row,{flex:1,minHeight:44}]}>
          <Text style={[ui.label,{flexShrink:1,fontSize:13,marginTop:0}]}>{dateLabel(selected)} · {current.sets} {current.sets===1?'set':'sets'}</Text><Feather name={details?'chevron-up':'chevron-down'} size={17} color={colors.muted}/>
        </Pressable>
        {selected!==today&&<Pressable accessibilityRole="button" onPress={()=>setChosen(null)} style={compact.control}><Text style={ui.link}>Today</Text></Pressable>}
      </View>
      {details&&<>
      {current.efforts.length>0&&<Text style={ui.caption}>Recorded effort: {current.efforts.join(' · ')}</Text>}
      {current.averageReserve!==null&&<Text style={ui.caption}>Average reps in reserve: {current.averageReserve} · {current.ratedSets} rated sets</Text>}
      {current.logs.length?current.logs.map(log=>{const totals=summarizeTraining(log);return <View key={trainingKey(log)} style={{gap:3,paddingVertical:6}}>
        <Text style={ui.body}>{log.exerciseName}</Text><Text style={ui.caption}>{totals.workingSets} working sets · {totals.totalAmount} {log.mode==='seconds'?'seconds':'reps'}{totals.externalVolumeKg?` · ${totals.externalVolumeKg} kg × reps`:''}</Text>
      </View>}):<Text style={ui.caption}>No workout entries for this date.</Text>}
      </>}
    </View>
    <Text style={[ui.caption,{fontSize:11,lineHeight:16}]}>{access.joined||access.hasRecords?`${access.joined?'Account started':'First saved activity'}: ${dateLabel(access.origin)}. History is available from this date only.`:'Your history begins when you save your first activity.'}</Text>
    {!access.premium&&<Pressable accessibilityRole="button" onPress={onUpgrade} style={{minHeight:44,justifyContent:'center'}}><Text style={ui.link}>Free: last 7 days · Unlock full history</Text></Pressable>}
  </View>;
}
