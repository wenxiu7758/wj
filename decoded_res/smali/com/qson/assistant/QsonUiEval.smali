.class public Lcom/qson/assistant/QsonUiEval;
.super Ljava/lang/Object;
.source "QsonUiEval.java"

# interfaces
.implements Ljava/lang/Runnable;

.field private final js:Ljava/lang/String;
.field private final webView:Landroid/webkit/WebView;

.method public constructor <init>(Landroid/webkit/WebView;Ljava/lang/String;)V
    .locals 0

    invoke-direct {p0}, Ljava/lang/Object;-><init>()V

    iput-object p1, p0, Lcom/qson/assistant/QsonUiEval;->webView:Landroid/webkit/WebView;

    iput-object p2, p0, Lcom/qson/assistant/QsonUiEval;->js:Ljava/lang/String;

    return-void
.end method

.method public run()V
    .locals 3

    :try_start_0
    iget-object v0, p0, Lcom/qson/assistant/QsonUiEval;->webView:Landroid/webkit/WebView;

    if-eqz v0, :cond_ret

    iget-object v1, p0, Lcom/qson/assistant/QsonUiEval;->js:Ljava/lang/String;

    const/4 v2, 0x0

    invoke-virtual {v0, v1, v2}, Landroid/webkit/WebView;->evaluateJavascript(Ljava/lang/String;Landroid/webkit/ValueCallback;)V
    :try_end_0
    .catch Ljava/lang/Throwable; {:try_start_0 .. :try_end_0} :catch_0

    goto :cond_ret

    :catch_0
    move-exception v0

    :cond_ret
    return-void
.end method
