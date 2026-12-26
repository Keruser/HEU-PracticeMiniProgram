// GPL-3.0. Retain v1.2.1's Activity, WebView profile and exact asset URL.
package org.study.shizheng.quiz;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.view.ViewGroup;
import android.webkit.*;
import org.json.JSONObject;
import java.io.*;
import java.nio.charset.StandardCharsets;
import java.text.SimpleDateFormat;
import java.util.*;

@SuppressWarnings("deprecation")
public final class StudyActivity extends Activity {
    private static final String HOME = "file:///android_asset/index.html";
    private static final int EXPORT = 82, IMPORT = 83, LIMIT = 8*1024*1024;
    private WebView browser;
    private boolean busy;
    private String pending;

    @Override protected void onCreate(Bundle state) {
        super.onCreate(state);
        browser = new WebView(this);
        WebSettings ws = browser.getSettings();
        ws.setJavaScriptEnabled(true);
        ws.setDomStorageEnabled(true);
        ws.setBlockNetworkLoads(false);
        ws.setAllowContentAccess(false);
        ws.setAllowFileAccess(false);
        ws.setAllowFileAccessFromFileURLs(false);
        ws.setAllowUniversalAccessFromFileURLs(false);
        ws.setSupportMultipleWindows(false);
        browser.setWebViewClient(new WebViewClient(){
            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest req){ return true; }
            @Override public boolean shouldOverrideUrlLoading(WebView view, String url){ return true; }
        });
        browser.addJavascriptInterface(new StudyFiles(),"StudyFiles");
        browser.setHorizontalScrollBarEnabled(false);
        setContentView(browser);
        browser.loadUrl(HOME);
    }
    private boolean local(){ return browser != null && HOME.equals(browser.getUrl()) && !isFinishing(); }
    public final class StudyFiles {
        @JavascriptInterface public void save(final String text) {
            runOnUiThread(() -> choose(EXPORT, text));
        }
        @JavascriptInterface public void read() {
            runOnUiThread(() -> choose(IMPORT, null));
        }
    }
    private void choose(int kind, String text) {
        if (!local() || busy) return;
        Intent intent = new Intent(kind==EXPORT?Intent.ACTION_CREATE_DOCUMENT:Intent.ACTION_OPEN_DOCUMENT);
        intent.addCategory(Intent.CATEGORY_OPENABLE);
        if(kind==EXPORT) {
            if(text==null || text.getBytes(StandardCharsets.UTF_8).length>LIMIT){ finishIO("error","");return; }
            String timestamp=new SimpleDateFormat("yyyyMMdd_HHmmss", Locale.ROOT).format(new Date());
            intent.setType("application/json");
            intent.putExtra(Intent.EXTRA_TITLE,"StudyQuiz_"+timestamp+".json");
        } else intent.setType("*/*");
        pending=text; busy=true;
        try { startActivityForResult(intent,kind); }
        catch(RuntimeException e) { finishIO("error",""); }
    }
    @Override protected void onActivityResult(int kind,int result,Intent data) {
        super.onActivityResult(kind,result,data);
        if(kind!=IMPORT && kind!=EXPORT)return;
        Uri uri=data==null?null:data.getData();
        if(result!=RESULT_OK || uri==null){ finishIO("cancel","");return; }
        if(!"content".equals(uri.getScheme())||!busy||(kind==EXPORT&&pending==null)){
            finishIO("error","");return;
        }
        final String payload=pending;
        new Thread(() -> {
            try{
                if(kind==EXPORT){
                    try(OutputStream out=getContentResolver().openOutputStream(uri,"wt")){
                        if(out==null)throw new IOException();
                        out.write(payload.getBytes(StandardCharsets.UTF_8));
                    }
                    finishIO("done","");
                }else{
                    ByteArrayOutputStream bytes=new ByteArrayOutputStream();
                    try(InputStream in=getContentResolver().openInputStream(uri)){
                        if(in==null)throw new IOException();
                        byte[] buf=new byte[16384];
                        int n;
                        while((n=in.read(buf))!=-1){
                            if(bytes.size()+n>LIMIT)throw new IOException();
                            bytes.write(buf,0,n);
                        }
                    }
                    finishIO("read",bytes.toString("UTF-8"));
                }
            }catch(Exception e){finishIO("error","");}
        },"StudyFiles").start();
    }
    private void finishIO(String tag,String content){
        runOnUiThread(() -> {
            busy=false;pending=null;
            if(local()){
                String json=JSONObject.quote(content).replace("\u2028","\\u2028").replace("\u2029","\\u2029");
                browser.evaluateJavascript("window.studyFileResult && window.studyFileResult('"+tag+"',"+json+")",null);
            }
        });
    }
    @Override public void onBackPressed(){
        if(browser==null){super.onBackPressed();return;}
        browser.evaluateJavascript("typeof window.quizBack === 'function' && window.quizBack()",v -> {
            if (!"true".equals(v))moveTaskToBack(true);
        });
    }
    @Override protected void onDestroy(){
        if(browser!=null){
            if(browser.getParent() instanceof ViewGroup)((ViewGroup)browser.getParent()).removeView(browser);
            browser.removeJavascriptInterface("StudyFiles");
            browser.destroy();browser=null;
        }
        super.onDestroy();
    }
}
