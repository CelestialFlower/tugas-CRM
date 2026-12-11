<?php
namespace App\Http\Controllers;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;

class AccountController extends Controller
{
    private array $rules = [
        'name' => 'required|max:100', 'business_name' => 'nullable|max:100',
        'phone' => 'required|max:20', 'address' => 'required|max:500',
        'segment' => 'required|in:pengepul,kedai_kopi,roastery_reseller,rumahan',
    ];
    public function register(Request $r) {
        $data = $r->validate($this->rules + [
            'email' => 'required|email|unique:users', 'password' => 'required|min:8|confirmed']);
        Auth::login(User::create($data));
        $r->session()->regenerate();
        return redirect()->intended('/profil');
    }
    public function login(Request $r) {
        $cred = $r->validate(['email' => 'required|email', 'password' => 'required']);
        if (!Auth::attempt($cred)) return back()->withErrors(['email' => 'Email atau password salah.'])->onlyInput('email');
        $r->session()->regenerate();
        return redirect()->intended('/profil');
    }
    public function logout(Request $r) {
        Auth::logout();
        $r->session()->invalidate();
        $r->session()->regenerateToken();
        return redirect('/');
    }
    public function profile(Request $r) {
        return view('profile', ['user' => $r->user(), 'orders' => $r->user()->orders()->with('items.product')->latest()->get()]);
    }
    public function update(Request $r) {
        $r->user()->update($r->validate($this->rules));
        return back()->with('ok', 'Profil diperbarui.');
    }
}
