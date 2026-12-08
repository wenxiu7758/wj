.class public Lcom/qson/assistant/MainActivity$QsonWebViewClient;
.super Landroid/webkit/WebViewClient;
.source "MainActivity.java"

.field final synthetic this$0:Lcom/qson/assistant/MainActivity;

.method constructor <init>(Lcom/qson/assistant/MainActivity;)V
    .locals 0

    iput-object p1, p0, Lcom/qson/assistant/MainActivity$QsonWebViewClient;->this$0:Lcom/qson/assistant/MainActivity;

    invoke-direct {p0}, Landroid/webkit/WebViewClient;-><init>()V

    return-void
.end method


# virtual methods
.method public shouldOverrideUrlLoading(Landroid/webkit/WebView;Landroid/webkit/WebResourceRequest;)Z
    .locals 1

    const/4 v0, 0x0

    return v0
.end method

.method public onReceivedError(Landroid/webkit/WebView;Landroid/webkit/WebResourceRequest;Landroid/webkit/WebResourceError;)V
    .locals 6

    if-eqz p2, :cond_ret

    invoke-interface {p2}, Landroid/webkit/WebResourceRequest;->isForMainFrame()Z

    move-result v0

    if-eqz v0, :cond_ret

    iget-object v0, p0, Lcom/qson/assistant/MainActivity$QsonWebViewClient;->this$0:Lcom/qson/assistant/MainActivity;

    invoke-virtual {v0}, Lcom/qson/assistant/MainActivity;->resolveBackendUrl()Ljava/lang/String;

    move-result-object v2

    new-instance v0, Ljava/lang/StringBuilder;

    invoke-direct {v0}, Ljava/lang/StringBuilder;-><init>()V

    const-string v1, "<!doctype html><html><meta name='viewport' content='width=device-width,initial-scale=1'><body style='background:#0B1120;color:#F1F5F9;font-family:sans-serif;padding:36px 20px;text-align:center'><h2>无法连接后端服务</h2><p style='color:#94A3B8;word-break:break-all'>"

    invoke-virtual {v0, v1}, Ljava/lang/StringBuilder;->append(Ljava/lang/String;)Ljava/lang/StringBuilder;

    invoke-virtual {v0, v2}, Ljava/lang/StringBuilder;->append(Ljava/lang/String;)Ljava/lang/StringBuilder;

    const-string v1, "</p><a href='"

    invoke-virtual {v0, v1}, Ljava/lang/StringBuilder;->append(Ljava/lang/String;)Ljava/lang/StringBuilder;

    invoke-virtual {v0, v2}, Ljava/lang/StringBuilder;->append(Ljava/lang/String;)Ljava/lang/StringBuilder;

    const-string v1, "' style='display:inline-block;margin-top:18px;padding:12px 28px;background:#2563EB;color:#fff;border-radius:10px;text-decoration:none;font-weight:bold'>重新连接</a><p style='color:#64748B;font-size:12px;margin-top:24px'>离线提示：之前导出到 Download/QSON/ 的模块与脚本仍可在本地直接刷入或使用</p></body></html>"

    invoke-virtual {v0, v1}, Ljava/lang/StringBuilder;->append(Ljava/lang/String;)Ljava/lang/StringBuilder;

    invoke-virtual {v0}, Ljava/lang/StringBuilder;->toString()Ljava/lang/String;

    move-result-object v2

    move-object v0, p1

    const/4 v1, 0x0

    const-string v3, "text/html"

    const-string v4, "UTF-8"

    const/4 v5, 0x0

    invoke-virtual/range {v0 .. v5}, Landroid/webkit/WebView;->loadDataWithBaseURL(Ljava/lang/String;Ljava/lang/String;Ljava/lang/String;Ljava/lang/String;Ljava/lang/String;)V

    :cond_ret
    return-void
.end method
