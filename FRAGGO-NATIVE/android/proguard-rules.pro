# Keep LibGDX native JNI bindings and KTX reflection classes intact if R8 is enabled later.
-keepattributes Signature,InnerClasses,EnclosingMethod
-keep class com.badlogic.gdx.** { *; }
-dontwarn com.badlogic.gdx.**
-dontwarn java.awt.**
-dontwarn javax.swing.**
