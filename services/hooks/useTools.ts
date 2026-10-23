import { NativeStorage } from '../StorageService';
import { useState, useEffect } from 'react';
import { ToolId } from '../../components/tools/types';
import { ALL_TOOL_IDS, readToolPreferences, TOOL_SETUP_VERSION } from '../toolPreferences';

export const useTools = () => {
    const [selection,setSelection]=useState(()=>readToolPreferences(NativeStorage.getItem('dw_tools_active'),NativeStorage.getItem('nanapp_tools_setup')));
    useEffect(()=>{
        if(selection.unavailable)return;
        NativeStorage.setItem('dw_tools_active',JSON.stringify(selection.active));
        NativeStorage.setItem('nanapp_tools_setup',TOOL_SETUP_VERSION);
    },[selection]);
    const toggleTool=(id:ToolId)=>{if(ALL_TOOL_IDS.includes(id))setSelection(previous=>({unavailable:false,active:previous.active.includes(id)?previous.active.filter(tool=>tool!==id):[...previous.active,id]}));};
    const enableAll=()=>setSelection({active:[...ALL_TOOL_IDS],unavailable:false});
    return {activeTools:selection.active,toggleTool,isToolActive:(id:ToolId)=>selection.active.includes(id),enableAll,preferencesUnavailable:selection.unavailable};
};
